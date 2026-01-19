"use client";

import { cn } from "@/core/utils"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/core/ui/field"
import { Input } from "@/core/ui/input"
import { PasswordInput } from "@/core/ui/password-input"
import z from "zod"
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { passwordSchema } from "@/core/validation"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { LoadingButton } from "@/shared/components/ui/loading-button"
import { getErrorMessage } from "@/core/errors/error-mapping";
import { toast } from "sonner";
import { authClient } from "@/core/auth/auth-client";
import Link from "next/link";
import { Button } from "@/core/ui/button";
import { ArrowLeft, HomeIcon, UserPlusIcon } from "lucide-react";

const signUpSchema = z
  .object({
    name: z.string().min(1, { message: "El nombre es obligatorio" }),
    email: z.email({ message: "Por favor ingresa un correo válido" }),
    password: passwordSchema,
    passwordConfirmation: z
      .string()
      .min(1, { message: "Por favor confirma la contraseña" }),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Las contraseñas no coinciden",
    path: ["passwordConfirmation"],
  });

type SignUpValues = z.infer<typeof signUpSchema>;

export function SignupForm({ className, ...props }: React.ComponentProps<"form">) {
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      passwordConfirmation: "",
    },
  });

  async function onSubmit(values: SignUpValues) {
    setError(null);
    const toastId = toast.loading("Registrando usuario...");
    const { error } = await authClient.signUp.email({
      email: values.email,
      password: values.password,
      name: values.name,
    });
    toast.dismiss(toastId);
    if (error?.code) {
      const message = getErrorMessage(error.code);
      setError(message);
      toast.error(message);
    } else {
      toast.success("Cuenta creada exitosamente");
      router.refresh();
      router.push("/dashboard");
    }
  }

  const loading = form.formState.isSubmitting;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className={cn("", className)}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">Registrar Usuario</h1>
          <p className="text-muted-foreground text-sm text-balance">
            Llena el siguiente formulario para crear un usuario
          </p>
        </div>

        {/* NOMBRE */}
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="name">Nombre</FieldLabel>
              <Input {...field} id="name" placeholder="Ingresa tu nombre" />
              {fieldState.error ? (
                <FieldError className="pl-1" errors={[fieldState.error]} />
              ) : (
                <FieldDescription className="pl-1">
                  Ingresa tu nombre completo
                </FieldDescription>
              )}
            </Field>
          )}
        />

        {/* EMAIL */}
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="email">Correo Electrónico</FieldLabel>
              <Input {...field} id="email" type="email" placeholder="Ingresa tu correo" />

              {fieldState.error ? (
                <FieldError className="pl-1" errors={[fieldState.error]} />
              ) : (
                <FieldDescription className="pl-1">
                  Usaremos esto para identificarte
                </FieldDescription>
              )}
            </Field>
          )}
        />

        {/* PASSWORD */}
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password">Contraseña</FieldLabel>
              <PasswordInput {...field} id="password" placeholder="Ingresa tu contraseña" />
              {fieldState.error ? (
                <FieldError className="pl-1" errors={[fieldState.error]} />
              ) : (
                <FieldDescription className="pl-1">
                  8 caracteres y un símbolo
                </FieldDescription>
              )}
            </Field>
          )}
        />

        {/* CONFIRM PASSWORD */}
        <Controller
          name="passwordConfirmation"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="passwordConfirmation">Confirmar Contraseña</FieldLabel>
              <PasswordInput
                {...field}
                id="passwordConfirmation"
                placeholder="Confirma tu contraseña"
              />
              {fieldState.error ? (
                <FieldError className="pl-1" errors={[fieldState.error]} />
              ) : (
                <FieldDescription className="pl-1">
                  Debe coincidir con la contraseña
                </FieldDescription>
              )}
            </Field>
          )}
        />
        {/* ERROR GLOBAL */}
        {error && (
          <div role="alert" className="text-sm text-center w-full bg-red-50 p-2.5 dark:bg-destructive/50 text-red-600 dark:text-red-100 rounded-lg">
            {error}
          </div>
        )}
        {/* BOTONES */}
        <Field className="grid grid-cols-2 gap-2">
          <Link href="/dashboard" prefetch={false}>
            <Button variant="outline" className="w-full"><HomeIcon />Regresar</Button>
          </Link>
          <LoadingButton type="submit" loading={loading}>
            <UserPlusIcon />Crear cuenta
          </LoadingButton>
        </Field>

        <FieldSeparator>Loviu</FieldSeparator>


      </FieldGroup>
    </form>
  );
}