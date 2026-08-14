import Bookshelf from "./Bookshelf"
import ButtonSlides from "./ButtonSlides"

const shelfRows = [
  [
    { title: "Week 1", date: "Jan 12", detail: "4 chunks indexed", accent: false },
    { title: "Week 2", date: "Jan 19", detail: "6 chunks indexed", accent: false },
    { title: "Week 3", date: "Jan 26", detail: "5 chunks indexed", accent: true },
    { title: "Week 4", date: "Feb 2", detail: "3 chunks indexed", accent: true },
    { title: "Week 5", date: "Feb 9", detail: "7 chunks indexed", accent: false },
     { title: "Syllabus", date: "nil", detail: "1 chunk indexed", accent: false },
    { title: "Rubric", date: "nil", detail: "1 chunk indexed", accent: false },
     { title: "Week 5", date: "Feb 9", detail: "7 chunks indexed", accent: false },
     { title: "Syllabus", date: "nil", detail: "1 chunk indexed", accent: false },
    { title: "Rubric", date: "nil", detail: "1 chunk indexed", accent: false },
    { title: "Notes", date: "nil", detail: "9 chunks indexed", accent: true },
    { title: "Slides", date: "nil", detail: "12 chunks indexed", accent: false },
    { title: "README", date: "nil", detail: "1 chunk indexed", accent: false },
    { title: "Week 3", date: "Jan 26", detail: "5 chunks indexed", accent: true },
    { title: "Week 4", date: "Feb 2", detail: "3 chunks indexed", accent: false },
    { title: "Week 5", date: "Feb 9", detail: "7 chunks indexed", accent: true },
     { title: "Syllabus", date: "nil", detail: "1 chunk indexed", accent: false },
  ],
//   [
//     { title: "Syllabus", date: "—", detail: "1 chunk indexed", accent: false },
//     { title: "Rubric", date: "—", detail: "1 chunk indexed", accent: false },
//     { title: "Notes", date: "—", detail: "9 chunks indexed", accent: true },
//     { title: "Slides", date: "—", detail: "12 chunks indexed", accent: false },
//     { title: "README", date: "—", detail: "1 chunk indexed", accent: false },
//   ],
]

export default function Hero() {
  return (
    <header className="bg-ink px-8 py-16 flex flex-wrap gap-12 items-center min-h-[420px]">
     <main className="flex justify-between flex-wrap w-full gap-[clamp(1rem,4vw,3rem)]">
         <div className="flex-1 w-11/12 max-w-xl mx-auto ">
        <h1 className="font-serif text-4xl leading-tight text-page mb-5">
          Your scattered class materials, finally in one place
        </h1>
        <p className="text-base text-paper/70 mb-7 max-w-sm">
          Connect Drive, GitHub, and more. Ask a question, get an answer, and jump straight to the source.
        </p>
<a href="/get-started">
  <ButtonSlides variant="light">
    Get Started
</ButtonSlides>
</a>
      </div>

      <Bookshelf shelfRows={shelfRows} />
     </main>
    </header>
  )
}