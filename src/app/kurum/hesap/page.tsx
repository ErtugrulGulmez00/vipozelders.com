import type { Metadata } from "next";
import { PasswordForm } from "@/components/panel/password-form";
import { Alert, Card, CardBody, CardHeader, DescriptionList, PageHeader } from "@/components/ui/primitives";
import { CENTER_ROLE_LABEL } from "@/lib/center/permissions";
import { requireCenter } from "@/server/center/context";
import { OwnContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Hesabım" };

export default async function CenterAccountPage() {
  const ctx = await requireCenter();
  const { user } = ctx;
  // Kurum girişiyle açılan hesap iletişim bilgisini burada değiştirir; sitenin öğretmen/veli hesabı kendi ayarlarından
  const ownAccount = user.role === "CENTER";
  const isOwner = ctx.member.role === "OWNER";
  const note = isOwner ? "Ad ve rol değişikliği için Personel sayfasını kullanın." : "Ad ve rol değişiklikleri için kurum yöneticinize başvurun.";
  return (
    <>
      <PageHeader title="Hesabım" />
      {ownAccount && !user.email ? (
        <Alert tone="warning" title="E-posta adresiniz yok" className="mb-6">
          Şifrenizi unutursanız kendiniz sıfırlayamazsınız. Aşağıdan e-posta adresinizi ekleyin.
        </Alert>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader title="Hesap" description={note} />
          <CardBody>
            <DescriptionList
              items={[
                { label: "Ad soyad", value: `${user.firstName} ${user.lastName}` },
                { label: "Kullanıcı adı", value: user.username ?? "—" },
                ...(ownAccount
                  ? []
                  : [
                      { label: "E-posta", value: user.email ?? "—" },
                      { label: "Telefon", value: user.phone ?? "—" },
                    ]),
                { label: "Kurum", value: ctx.center.name },
                { label: "Rol", value: CENTER_ROLE_LABEL[ctx.member.role] },
              ]}
            />
          </CardBody>
        </Card>
        <div className="space-y-6">
          {ownAccount ? (
            <Card>
              <CardHeader title="İletişim bilgileri" />
              <CardBody>
                <OwnContactForm email={user.email} phone={user.phone} />
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="Şifre değiştir" />
            <CardBody>
              <PasswordForm />
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
