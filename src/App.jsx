import Hero from './components/Hero'
import { Faq, Final, Footer, Format, Pain, Program, Results, StickyBar, Strip, Tariffs, Trust } from './components/Sections'
import { useReveal, useScrollProgress, useStickyBar } from './lib'

export default function App() {
  const prog = useScrollProgress()
  const show = useStickyBar()
  useReveal()
  return (
    <>
      <div className="scroll-progress" ref={prog} aria-hidden="true" />
      <a className="skip" href="#main">Asosiy qismga o‘tish</a>
      <Hero />
      <Strip />
      <main id="main">
        <Pain /><Results /><Program /><Format /><Trust /><Tariffs /><Faq /><Final />
      </main>
      <Footer />
      <StickyBar show={show} />
    </>
  )
}
