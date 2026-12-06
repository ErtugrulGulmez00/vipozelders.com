"use client";

import { useState } from "react";
import { updateOwnContactAction } from "@/actions/center/organization";
import { ActionForm, FieldError, SubmitButton } from "@/components/forms/action-form";
import { Field, Input } from "@/components/ui/form";
import { PhoneInput } from "@/components/ui/phone-input";

export function OwnContactForm({ email, phone }: { email: string | null; phone: string | null }) {
  const [value, setValue] = useState(email ?? "");
  const emailChanged = value.trim().toLowerCase() !== (email ?? "");
  return (
    <ActionForm action={updateOwnContactAction} className="space-y-3">
      <Field label="E-posta" htmlFor="own-email" hint="Şifrenizi unutursanız sıfırlama bağlantısı bu adrese gelir.">
        <Input id="own-email" name="email" type="email" autoComplete="email" value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <FieldError name="email" />
      <Field label="Cep telefonu" htmlFor="own-phone">
        <PhoneInput id="own-phone" name="phone" defaultValue={phone ?? ""} placeholder="05XX XXX XX XX" />
      </Field>
      <FieldError name="phone" />
      {emailChanged ? (
        <>
          <Field label="Mevcut şifre" htmlFor="own-current" hint="E-posta değişikliğini onaylamak için">
            <Input id="own-current" name="current" type="password" autoComplete="current-password" required />
          </Field>
          <FieldError name="current" />
        </>
      ) : null}
      <SubmitButton variant="outline">Kaydet</SubmitButton>
    </ActionForm>
  );
}
