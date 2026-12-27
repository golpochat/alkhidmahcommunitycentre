export type SmtpEncryptionType = "NONE" | "TLS" | "SSL";

export interface SmtpProviderPreset {
  id: string;
  label: string;
  smtpHost: string;
  smtpPort: number;
  encryption: SmtpEncryptionType;
  smtpUsername?: string;
  usernameHint?: string;
  passwordHint?: string;
}

export const SMTP_PROVIDER_PRESETS: SmtpProviderPreset[] = [
  {
    id: "gmail",
    label: "Gmail",
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    encryption: "TLS",
    usernameHint: "Use the full Gmail address.",
    passwordHint: "Use a Gmail app password, not the normal account password.",
  },
  {
    id: "sendgrid",
    label: "SendGrid",
    smtpHost: "smtp.sendgrid.net",
    smtpPort: 587,
    encryption: "TLS",
    smtpUsername: "apikey",
    usernameHint: "SendGrid SMTP username is always apikey.",
    passwordHint: "Paste a SendGrid API key with Mail Send permission.",
  },
  {
    id: "brevo",
    label: "Brevo",
    smtpHost: "smtp-relay.brevo.com",
    smtpPort: 587,
    encryption: "TLS",
    usernameHint: "Use the SMTP login from Brevo, usually your account email.",
    passwordHint: "Use the Brevo SMTP key, not the account password.",
  },
  {
    id: "resend",
    label: "Resend",
    smtpHost: "smtp.resend.com",
    smtpPort: 587,
    encryption: "TLS",
    smtpUsername: "resend",
    usernameHint: "Resend SMTP username is always resend.",
    passwordHint: "Paste a Resend API key.",
  },
  {
    id: "outlook",
    label: "Outlook",
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    encryption: "TLS",
    usernameHint: "Use the full Outlook or Microsoft 365 email address.",
  },
  {
    id: "mailgun",
    label: "Mailgun",
    smtpHost: "smtp.mailgun.org",
    smtpPort: 587,
    encryption: "TLS",
  },
  {
    id: "amazon-ses",
    label: "Amazon SES",
    smtpHost: "email-smtp.eu-west-1.amazonaws.com",
    smtpPort: 587,
    encryption: "TLS",
    usernameHint: "Use the SES SMTP username, not the AWS access key ID.",
    passwordHint: "Use the SES SMTP password.",
  },
  {
    id: "custom",
    label: "Custom",
    smtpHost: "",
    smtpPort: 587,
    encryption: "TLS",
  },
];

export const SMTP_PORT_OPTIONS = ["25", "465", "587"] as const;

export const SMTP_ENCRYPTION_OPTIONS: { value: SmtpEncryptionType; label: string }[] =
  [
    { value: "NONE", label: "None" },
    { value: "TLS", label: "TLS" },
    { value: "SSL", label: "SSL" },
  ];

export function findProviderPreset(provider: string) {
  const normalized = provider.trim().toLowerCase();
  return (
    SMTP_PROVIDER_PRESETS.find(
      (preset) =>
        preset.id === normalized ||
        preset.label.toLowerCase() === normalized
    ) ?? SMTP_PROVIDER_PRESETS.find((preset) => preset.id === "custom")
  );
}

export function encryptionToSecure(encryption: SmtpEncryptionType) {
  return encryption === "SSL";
}
