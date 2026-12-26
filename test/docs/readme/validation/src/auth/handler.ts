// #region implements
// src/auth/handler.ts
// @implements FR-001
export class AuthHandler {
  signIn(email: string, password: string): boolean {
    return email !== '' && password !== '';
  }
}
// #endregion
