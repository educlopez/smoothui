"use client";

import FloatInput, {
  type FloatInputProps,
} from "@repo/smoothui/components/float-input";
import { Lock, Mail, User } from "lucide-react";

const scene = (props: FloatInputProps) => (
  <FloatInput className="w-full max-w-xs" {...props} />
);

const EmailDemo = () =>
  scene({
    autoComplete: "email",
    icon: <Mail />,
    label: "Email address",
    name: "email",
    placeholder: "alex@example.com",
    required: true,
    type: "email",
  });
const UsernameDemo = () =>
  scene({
    autoComplete: "username",
    icon: <User />,
    label: "Username",
    name: "username",
    placeholder: "alex",
  });
const PasswordDemo = () =>
  scene({
    autoComplete: "current-password",
    icon: <Lock />,
    label: "Password",
    name: "password",
    placeholder: "Enter your password",
    type: "password",
  });

export const demoScenes = {
  Email: EmailDemo,
  Features: EmailDemo,
  Password: PasswordDemo,
  Username: UsernameDemo,
};

export default EmailDemo;
