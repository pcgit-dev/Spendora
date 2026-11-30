
import { api } from "./client";

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
} from "../auth/types";


export async function loginApi(
  payload: LoginRequest
): Promise<LoginResponse> {

  const response =
    await api.post<LoginResponse>(
      "/auth/login",
      payload
    );

  return response.data;
}


export async function getCurrentUserApi():
  Promise<AuthUser> {

  const response =
    await api.get<AuthUser>(
      "/auth/me"
    );

  return response.data;
}
