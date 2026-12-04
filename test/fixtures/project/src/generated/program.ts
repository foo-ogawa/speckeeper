// The program the command specifications of the example project are checked against.
const program = { command: (name: string) => name };
program.command('lint');
program.command('build');
