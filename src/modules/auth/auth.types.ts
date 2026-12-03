export interface RegisterDTO {
  username: string;
  email: string;
  password: string;
}

export interface UpdateProfileDTO {
  username?: string;
  email?: string;
  password?: string;
}
