"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { IconCircleCheckFilled } from "@tabler/icons-react";
import { Camera, Loader2, Pencil, Save, X } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { authClient } from "@/core/auth/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/core/ui/avatar";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import { cn } from "@/core/utils";
import { roleIcons, roleNames, roleStyles } from "@/shared/constants/roles";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";
import { PasswordInput } from "@/core/ui/password-input";
import { Separator } from "@/core/ui/separator";
import { passwordSchema } from "@/core/validation";

const personalInfoSchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio"),
});

const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "La contraseña actual es obligatoria"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type PersonalInfoFormValues = z.infer<typeof personalInfoSchema>;
type PasswordChangeFormValues = z.infer<typeof passwordChangeSchema>;

interface ProfileInfoPageProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    position: string;
    image?: string | null;
  };
}

export default function ProfileInfoPage({ user }: ProfileInfoPageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPendingPersonalInfo, startTransitionPersonalInfo] = useTransition();
  const [isPendingPassword, startTransitionPassword] = useTransition();

  const personalInfoForm = useForm<PersonalInfoFormValues>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      name: user.name,
    },
  });

  const passwordForm = useForm<PasswordChangeFormValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const profileData = {
    name: personalInfoForm.watch("name"),
    email: user.email,
    position: user.position || "No especificado",
    roleEn: user.role,
    role: (roleNames[user.role as keyof typeof roleNames] || user.role),
    roleKey: user.role as keyof typeof roleNames,
    RoleIcon: roleIcons[user.role as keyof typeof roleNames] || roleIcons.Admin,
    avatar: user.image || "/images/nicki-billie.jpg",
    coverImage: "/images/snoopy-portada.jpg",
  };

  async function onSubmitPersonalInfo(values: PersonalInfoFormValues) {
    startTransitionPersonalInfo(async () => {
      try {
        const updateResult = await authClient.updateUser({
          name: values.name,
        });

        if (updateResult.error) {
          toast.error("Error al actualizar perfil");
          return;
        }

        toast.success("Perfil actualizado correctamente");
        setIsEditing(false);
      } catch (error) {
        toast.error("Error al actualizar perfil");
        console.error(error);
      }
    });
  }

  async function onSubmitPassword(values: PasswordChangeFormValues) {
    startTransitionPassword(async () => {
      try {
        const passwordResult = await authClient.changePassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
          revokeOtherSessions: false,
        });

        if (passwordResult.error) {
          toast.error("La contraseña actual es incorrecta");
          return;
        }

        if (values.currentPassword === values.newPassword) {
          toast.error("La contraseña actual es igual a la nueva contraseña");
          return;
        }

        toast.success("Contraseña actualizada correctamente");
        setIsEditing(false);
        passwordForm.reset();
      } catch (error) {
        toast.error("Error al cambiar contraseña");
        console.error(error);
      }
    });
  }

  return (
    <div className="bg-muted/30 mb-8">
      <div className="bg-background">
        <div className="">
          {/* Cover Photo */}
          <div className="relative h-64 md:h-80 bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5 overflow-hidden rounded-lg">
            <Image
              src={profileData.coverImage}
              alt="Foto de portada del usuario"
              fill
              className="object-cover"
              priority
            />
            {isEditing && (
              <Button
                variant="secondary"
                size="sm"
                className="absolute top-4 right-4 gap-2 shadow-lg"
              >
                <Camera className="h-4 w-4" />
                Cambiar portada
              </Button>
            )}
          </div>

          {/* Profile Section */}
          <div className="relative px-4 md:px-8">
            {/* Profile Photo - Overlapping cover */}
            <div className="relative -mt-16 md:-mt-20 mb-4">
              <div className="flex items-end justify-between flex-wrap gap-4">
                <div className="relative">
                  <Avatar className="size-32 md:h-40 md:w-40 border-4 border-background shadow-xl">
                    <AvatarImage
                      src={profileData.avatar}
                      alt={profileData.name}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-3xl font-semibold bg-primary text-primary-foreground">
                      {profileData.name
                        .split(" ")
                        .map((n) => Array.from(n)[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <Button
                      size="icon"
                      variant="secondary"
                      className="absolute bottom-2 right-2 h-8 w-8 rounded-full shadow-lg"
                    >
                      <Camera className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {/* Edit Button */}
                <div className="mb-4">
                  {!isEditing && (
                    <Button
                      onClick={() => setIsEditing(true)}
                      className="gap-2 bg-blue-500 text-white dark:bg-primary dark:text-primary-foreground hover:bg-blue-600 dark:hover:opacity-90"
                    >
                      <Pencil className="h-4 w-4" />
                      Editar perfil
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Information */}
            <div className="pb-8 border-b border-border">
              <div className="space-y-2">
                <div className="sm:flex md:items-center gap-2">
                  <h1 className="text-3xl font-bold tracking-tight text-foreground">
                    {profileData.name}
                  </h1>
                  <Badge variant="outline" className="px-2.5 py-1.5 mt-2">
                    <profileData.RoleIcon className={cn("size-3.5!", roleStyles[profileData.roleKey] || "text-gray-500")} />
                    <span className="text-sm">{profileData.role}</span>
                  </Badge>
                </div>
                <p className="text-lg text-muted-foreground">
                  {profileData.position}
                </p>
              </div>
            </div>

            {/* Content Section */}
            {!isEditing ? (
              /* View Mode - Display Information */
              <div className="space-y-6">
                <Card className="border-0 bg-transparent shadow-none">
                  <CardHeader className="p-0">
                    <CardTitle className="text-lg font-semibold">
                      Información Personal
                    </CardTitle>
                    <CardDescription>Información de contacto</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">
                        Correo Electrónico
                      </Label>
                      <p className="text-base mt-1">{profileData.email}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          Rol
                        </Label>
                        <p className="text-base mt-1">{profileData.role}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          Puesto
                        </Label>
                        <p className="text-base mt-1">{profileData.position}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              /* Edit Mode - Show Forms */
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Personal Information Form */}
                <Card className="border-0 bg-transparent shadow-none p-0">
                  <CardHeader className="p-0">
                    <CardTitle className="text-lg font-semibold">
                      Información Personal
                    </CardTitle>
                    <CardDescription>
                      Actualiza tu nombre y correo electrónico
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 pr-4">
                    <form
                      className="space-y-4"
                      onSubmit={personalInfoForm.handleSubmit(
                        onSubmitPersonalInfo,
                      )}
                    >
                      <div className="space-y-2">
                        <Label htmlFor="name" className="text-sm font-medium">
                          Nombre Completo
                        </Label>
                        <Input
                          id="name"
                          {...personalInfoForm.register("name")}
                          placeholder="Tu nombre completo"
                          disabled={isPendingPersonalInfo}
                        />
                        {personalInfoForm.formState.errors.name && (
                          <p className="text-sm text-destructive">
                            {personalInfoForm.formState.errors.name.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-medium">
                          Correo Electrónico
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          value={profileData.email}
                          disabled
                          className="bg-muted"
                        />
                        <p className="text-xs text-muted-foreground">
                          Solicita el cambio de correo al administrador
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Rol</Label>
                          <Input
                            value={profileData.role}
                            disabled
                            className="bg-muted"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Puesto</Label>
                          <Input
                            value={profileData.position}
                            disabled
                            className="bg-muted"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Rol y puesto son gestionados por el administrador
                      </p>

                      <div className="flex gap-3 pt-4 justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            personalInfoForm.reset();
                            setIsEditing(false);
                          }}
                          disabled={isPendingPersonalInfo}
                          className="gap-2"
                        >
                          <X className="h-4 w-4" />
                          Cancelar
                        </Button>
                        <Button
                          type="submit"
                          disabled={isPendingPersonalInfo}
                          className="gap-2 bg-blue-500 text-white dark:bg-primary dark:text-primary-foreground hover:bg-blue-600 dark:hover:opacity-90"
                        >
                          {isPendingPersonalInfo && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          <Save className="h-4 w-4" />
                          Guardar Cambios
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* separator */}
                <Separator className="md:hidden my-4" />

                {/* Change Password Form */}
                <Card className="border-0 bg-transparent shadow-none p-0">
                  <CardHeader className="p-0">
                    <CardTitle className="text-lg font-semibold">
                      Cambiar Contraseña
                    </CardTitle>
                    <CardDescription>Actualiza tu contraseña</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 pr-4">
                    <form
                      onSubmit={passwordForm.handleSubmit(onSubmitPassword)}
                      className="space-y-4"
                    >
                      <div className="space-y-2">
                        <Label
                          htmlFor="currentPassword"
                          className="text-sm font-medium"
                        >
                          Contraseña Actual
                        </Label>
                        <PasswordInput
                          id="currentPassword"
                          {...passwordForm.register("currentPassword")}
                          placeholder="Tu contraseña actual"
                          disabled={isPendingPassword}
                        />
                        {passwordForm.formState.errors.currentPassword && (
                          <p className="text-sm text-destructive">
                            {
                              passwordForm.formState.errors.currentPassword
                                .message
                            }
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label
                          htmlFor="newPassword"
                          className="text-sm font-medium"
                        >
                          Nueva Contraseña
                        </Label>
                        <PasswordInput
                          id="newPassword"
                          {...passwordForm.register("newPassword")}
                          placeholder="Nueva contraseña"
                          disabled={isPendingPassword}
                        />
                        {passwordForm.formState.errors.newPassword ? (
                          <p className="text-sm text-destructive">
                            {passwordForm.formState.errors.newPassword.message}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            Debe contener al menos 8 caracteres y un caracter
                            especial
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label
                          htmlFor="confirmPassword"
                          className="text-sm font-medium"
                        >
                          Confirmar Contraseña
                        </Label>
                        <PasswordInput
                          id="confirmPassword"
                          {...passwordForm.register("confirmPassword")}
                          placeholder="Confirma tu nueva contraseña"
                          disabled={isPendingPassword}
                        />
                        {passwordForm.formState.errors.confirmPassword && (
                          <p className="text-sm text-destructive">
                            {
                              passwordForm.formState.errors.confirmPassword
                                .message
                            }
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Deja los campos vacíos si no deseas cambiar tu
                        contraseña
                      </p>

                      <div className="flex gap-3 pt-4 justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            passwordForm.reset();
                            setIsEditing(false);
                          }}
                          disabled={isPendingPassword}
                          className="gap-2"
                        >
                          <X className="h-4 w-4" />
                          Cancelar
                        </Button>
                        <Button
                          type="submit"
                          disabled={isPendingPassword}
                          className="gap-2 bg-blue-500 text-white dark:bg-primary dark:text-primary-foreground hover:bg-blue-600 dark:hover:opacity-90  "
                        >
                          {isPendingPassword && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          <Save className="h-4 w-4" />
                          Cambiar Contraseña
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
