import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";

export const metadata: Metadata = {
  applicationName: "Classpath",
  title: "Classpath — Admissions workspace",
  description: "Turn more inquiries into enrollments. Manage prospective students, follow-ups and admissions in one clear workspace.",
  icons: { icon: "https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
