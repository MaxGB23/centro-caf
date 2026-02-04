import {
  type CreateUserFormValues,
  type UpdateUserFormValues,
  type UserData,
} from "./schemas";

export function getCreateUserDefaults(): CreateUserFormValues {
  return {
    name: "",
    email: "",
    role: "Viewer",
    position: "Otro",
    password: "",
    confirmPassword: "",
  };
}

export function getUpdateUserDefaults(user: UserData): UpdateUserFormValues {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    position: user.position,
    password: "",
    confirmPassword: "",
  };
}
