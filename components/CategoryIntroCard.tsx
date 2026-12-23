import Image from "next/image";
import type { CategoryIntro } from "@/lib/categoryIntros";

/** Words beside one real shop photo; on phones the photo sits on top as a slim strip. */
export default function CategoryIntroCard({ intro }: { intro: CategoryIntro }) {
  return (
    <div className="mt-4 flex flex-col-reverse overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-gold-200 sm:mt-5 sm:grid sm:grid-cols-[1.3fr_1fr]">
      <div className="px-5 pb-6 pt-5 sm:self-center sm:px-8 sm:py-8 lg:px-10">
        <h2 className="royal-title text-[1.4rem] font-bold leading-tight text-maroon-900 [text-wrap:balance] sm:text-3xl">
          {intro.title}
        </h2>
        <p className="mt-4 max-w-xl text-[15px] leading-7 text-maroon-800/90 sm:text-base sm:leading-7">
          {intro.body.map((part) =>
            typeof part === "string" ? (
              part
            ) : (
              <a
                key={part.href}
                href={part.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-maroon-900 underline decoration-gold-500 underline-offset-4"
              >
                {part.label}
              </a>
            )
          )}
        </p>
      </div>
      <div className="relative aspect-[2/1] sm:aspect-auto sm:min-h-[17rem]">
        <Image
          src={intro.photo.src}
          alt={intro.photo.alt}
          fill
          sizes="(min-width: 640px) 480px, 100vw"
          unoptimized
          className="object-cover"
        />
      </div>
    </div>
  );
}
