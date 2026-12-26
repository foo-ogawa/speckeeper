# Changelog

## 0.21.1

- Removed `speckeeper ssot compile-behaviors`. Move to the folder that you passed as `--root` and run `npx ssot-contracts compile-behaviors` with the other arguments.

## 0.21.0

- `speckeeper ssot compile-behaviors` can generate the check code for JavaScript, Go, Rust, Python and PHP.
- `verifyTests` matches annotations in Go, Rust, Python and PHP tests and reads the test results of each requirement from JUnit XML.
