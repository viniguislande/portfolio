import Header from '../components/Header/Header'
import Hero from '../components/Hero/Hero'
import Projects from '../components/Projects/Projects'
import About from '../components/About/About'
import Services from '../components/Services/Services'
import Manifesto from '../components/Manifesto/Manifesto'
import Contact from '../components/Contact/Contact'
import Footer from '../components/Footer/Footer'

function Home() {
  return (
    <div>
      <Header />
      <Hero />
      <section id="work" style={{ paddingTop: '11.25rem' }}>
        <Projects />
      </section>
      <section id="about" style={{ paddingTop: '11.25rem' }}>
        <About />
      </section>
      <div style={{ paddingTop: '11.25rem' }}>
        <Services />
      </div>
      <section id="manifesto" style={{ paddingTop: '11.25rem' }}>
        <Manifesto />
      </section>
      <section id="contact" style={{ paddingTop: '11.25rem' }}>
        <Contact />
      </section>
      <Footer />
    </div>
  )
}

export default Home
