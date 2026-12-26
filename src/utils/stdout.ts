/**
 * Runs `work` with what the code of the project writes to stdout (its config, its scanners and checks) sent to stderr: for a command whose stdout is one JSON
 * document. The command writes its document after it.
 */
// @implements CHECK-609, LINT-403, IMPACT-705
export async function withStdoutOnStderr<T>(work: () => Promise<T>): Promise<T> {
  const { write } = process.stdout;
  process.stdout.write = process.stderr.write.bind(process.stderr) as typeof write;
  try {
    return await work();
  } finally {
    process.stdout.write = write;
  }
}
