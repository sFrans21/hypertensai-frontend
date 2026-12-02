// template.tsx di-mount ulang setiap navigasi, jadi animasi masuk halaman berjalan tiap pindah page.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col animate-page-in">{children}</div>;
}
