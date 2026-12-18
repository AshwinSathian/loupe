// Runs a loupe runner from disk in Playwright MCP's browser_run_code_unsafe; paste this, not a runner:
//   async (page) => (<this file>)(page, { skillDir: "<skill dir as a JSON string>", script: "measure-runner.js", opts: {} })
async (page, { skillDir, script, opts = {} }) => {
  const read = async (name) => {
    const i = await page.evaluateHandle(() => Object.assign(document.createElement("input"), { type: "file" }));
    try { await i.setInputFiles(`${skillDir.replace(/[\\/]$/, "")}/scripts/${name}`); return await i.evaluate((f) => f.files[0].text()); } finally { await i.dispose(); }
  };
  return (0, eval)(`(${await read(script)})`)(page, { ...opts, skillDir, read });
}
