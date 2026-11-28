import { ApexButton } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-start justify-center gap-6 px-5 pt-24 md:px-10">
      <p className="label text-red">Error 404 · Off track</p>
      <h1 className="display text-[clamp(4rem,12vw,10rem)] text-white">Into the gravel.</h1>
      <ApexButton href="/">Back to the pits</ApexButton>
    </div>
  );
}
