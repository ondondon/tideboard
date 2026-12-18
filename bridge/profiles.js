// Optional personal logins. Only the official CLI reads its own authentication.
'use strict';

const fs = require('node:fs');
const { join } = require('node:path');

const profiles = {
  agy: {
    enable: 'ODDSBEAM_AGY_LOGIN', path: ['.gemini', 'config', 'agents', 'oddsbeam.md'],
    blocked: ['.gemini/config/agents.json', '.gemini/config/hooks.json', '.gemini/config/plugins',
      '.gemini/config/mcp_config.json', '.gemini/antigravity/mcp_config.json',
      '.gemini/antigravity-cli/mcp_config.json', '.gemini/config/skills']
  },
  copilot: {
    enable: 'ODDSBEAM_COPILOT_LOGIN', path: ['.copilot', 'agents', 'oddsbeam.agent.md'],
    blocked: ['.copilot/mcp-config.json', '.copilot/hooks', '.copilot/plugins', '.copilot/skills',
      '.copilot/extensions', '.copilot/copilot-instructions.md']
  }
};

function directory(path) {
  const info = fs.lstatSync(path);
  if (!info.isDirectory() || info.uid !== process.getuid() || (info.mode & 0o077))
    throw new Error('Unsafe login home');
}

function profile(engine) {
  if (!Object.hasOwn(profiles, engine)) throw new Error('Invalid engine');
  return profiles[engine];
}

function template(engine) {
  return fs.readFileSync(join(__dirname, 'analysis.' + engine + '.md'));
}

function prepare(engine, state) {
  const { path } = profile(engine);
  directory(state);
  const home = join(state, engine);
  // Never adopt or overwrite an existing login.
  fs.mkdirSync(home, { mode: 0o700 });
  fs.mkdirSync(join(home, ...path.slice(0, -1)), { recursive: true, mode: 0o700 });
  fs.writeFileSync(join(home, ...path), template(engine), { mode: 0o600, flag: 'wx' });
}

function loginHome(engine, state, config) {
  const { path, enable, blocked } = profile(engine);
  if (config[enable] !== '1') throw new Error('Engine unavailable');
  const home = join(state, engine);
  let parent = home;
  directory(parent);
  for (const segment of path.slice(0, -1)) {
    parent = join(parent, segment);
    directory(parent);
  }
  const agent = join(home, ...path);
  const expected = template(engine);
  const info = fs.lstatSync(agent);
  if (fs.readdirSync(parent).length !== 1 || !info.isFile() || info.nlink !== 1 ||
      info.uid !== process.getuid() || (info.mode & 0o077) || info.size !== expected.length ||
      !fs.readFileSync(agent).equals(expected))
    throw new Error('Unexpected agent configuration');
  for (const item of blocked) {
    const stat = fs.lstatSync(join(home, item), { throwIfNoEntry: false });
    if (stat && !(stat.isDirectory() && !fs.readdirSync(join(home, item)).length))
      throw new Error('Customizations are not supported');
  }
  return home;
}

function agyInit(first) {
  return first?.event === 'init' && first.init?.agent === 'oddsbeam' &&
    Array.isArray(first.init.tools) && first.init.tools.length === 0;
}

function agyResult(output) {
  const events = output.trim().split('\n').map(line => JSON.parse(line));
  const first = events[0], last = events.at(-1);
  if (!agyInit(first) ||
      !events.slice(1, -1).every(e => e?.event === 'step_update' &&
        !e.step_update?.tool_name && !e.step_update?.tool_info && !e.step_update?.subagent_info &&
        ['user_input', 'agent_response', 'checkpoint', 'thinking', 'system_message'].includes(e.step_update?.step_type)) ||
      last?.event !== 'result' || last.result?.status !== 'SUCCESS' ||
      last.result.num_turns !== 1 ||
      typeof last.result.response !== 'string' || !last.result.response.trim())
    throw new Error('Unexpected CLI response');
  return last.result.response.trim();
}

module.exports = { prepare, loginHome, agyInit, agyResult };
