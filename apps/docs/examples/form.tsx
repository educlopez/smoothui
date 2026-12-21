"use client";

import Checkbox from "@repo/smoothui/components/checkbox";
import Form, {
  FormControl,
  FormDescription,
  FormField,
  FormLabel,
  FormMessage,
} from "@repo/smoothui/components/form";
import Input from "@repo/smoothui/components/input";
import { useInterfaceSound } from "@repo/smoothui/components/interface-sounds";
import Select from "@repo/smoothui/components/select";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import type React from "react";
import { useState } from "react";

const subjectOptions = [
  { label: "General inquiry", value: "general" },
  { label: "Technical support", value: "support" },
  { label: "Sales", value: "sales" },
  { label: "Feedback", value: "feedback" },
];

interface FormData {
  acceptTerms: boolean;
  email: string;
  name: string;
  subject: string;
}

type FormErrors = Record<string, string | undefined>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(data: FormData): FormErrors {
  const errors: FormErrors = {};
  if (!data.name.trim()) {
    errors.name = "Name is required.";
  }
  if (!data.email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(data.email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (!data.subject) {
    errors.subject = "Please select a subject.";
  }
  if (!data.acceptTerms) {
    errors.acceptTerms = "You must accept the terms.";
  }
  return errors;
}

const FormDemo = () => {
  const play = useInterfaceSound();
  const [formData, setFormData] = useState<FormData>({
    acceptTerms: false,
    email: "",
    name: "",
    subject: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validate(formData);
    setErrors(validationErrors);

    const hasErrors = Object.values(validationErrors).some(Boolean);
    play(hasErrors ? "error" : "success");
    if (!hasErrors) {
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-2 p-8 text-center">
        <p className="font-medium text-lg" role="status">
          Request sent
        </p>
        <p className="text-muted-foreground text-sm">
          Thank you, {formData.name}.
        </p>
        <SmoothButton
          className="mt-2"
          onClick={() => {
            setSubmitted(false);
            setFormData({
              acceptTerms: false,
              email: "",
              name: "",
              subject: "",
            });
            setErrors({});
          }}
          type="button"
          variant="link"
        >
          Reset form
        </SmoothButton>
      </div>
    );
  }

  return (
    <div className="flex w-full justify-center px-4 py-6">
      <div className="w-full max-w-md">
        <Form errors={errors} onFormSubmit={handleSubmit}>
          <FormField name="name">
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input
                autoComplete="name"
                className="h-11 bg-card"
                name="name"
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Your name"
                type="text"
                value={formData.name}
              />
            </FormControl>
            <FormMessage />
          </FormField>

          <FormField name="email">
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input
                autoComplete="email"
                className="h-11 bg-card"
                name="email"
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="you@example.com"
                type="email"
                value={formData.email}
              />
            </FormControl>
            <FormDescription>We will never share your email.</FormDescription>
            <FormMessage />
          </FormField>

          <FormField name="subject">
            <FormLabel>Subject</FormLabel>
            <FormControl>
              <Select
                onValueChange={(val) =>
                  setFormData((prev) => ({ ...prev, subject: val }))
                }
                options={subjectOptions}
                placeholder="Select a subject"
                value={formData.subject}
              />
            </FormControl>
            <FormMessage />
          </FormField>

          <FormField name="acceptTerms">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={formData.acceptTerms}
                id="accept-terms"
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, acceptTerms: checked }))
                }
              />
              <label
                className="font-medium text-sm leading-none"
                htmlFor="accept-terms"
              >
                I accept the terms and conditions
              </label>
            </div>
            <FormMessage />
          </FormField>

          <SmoothButton data-sui-sound="off" type="submit" variant="candy">
            Submit
          </SmoothButton>
        </Form>
      </div>
    </div>
  );
};

export const demoScenes = {
  Features: FormDemo,
};

export default function FormDemoPage() {
  return <FormDemo />;
}
