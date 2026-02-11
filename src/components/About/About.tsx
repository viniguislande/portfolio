import aboutMain from '../../../assets/about_main.webp'
import { type24, type20_mobile } from '../../styles/typography'

function About() {
  const paragraphLeft =
    "I’m a digital designer focused on communication. I design visual systems that scale, but never at the cost of intention. My work balances structure and expression, aiming to create digital experiences that are both effective and memorable. Every decision is made to support the message, not just the layout."

  const paragraphRight =
    "Outside of work, I train table tennis and study Mandarin. Both demand consistency, patience and long-term focus, which naturally reflects in how I design. I’m interested in modern design culture, from Swiss foundations to contemporary references."

  const experiences = ['Superside', 'Carthagos', 'Grupo Rái', 'UX Agency', 'Devio']
  const education = [
    'Software engineering',
    'UX design',
    'Digital media design',
    'Graphic design',
    'Multimedia design'
  ]

  const desktopTextStyle = { ...type24, color: '#000000', margin: 0 } as const

  const desktopLabelStyle = {
    ...desktopTextStyle,
    fontSize: '1.5rem'
  } as const

  const mobileTextStyle = { ...type20_mobile, color: '#000000', margin: 0 } as const

  return (
    <section className="relative">
      {/* Desktop (md+) */}
      <div className="hidden md:block">
        <div className="grid-12 relative">
          {/* Row A: dois parágrafos */}
          <div style={{ gridColumn: '1 / 7', paddingTop: '1.5rem' }}>
            <p style={desktopTextStyle}>{paragraphLeft}</p>
          </div>
          <div style={{ gridColumn: '7 / 13', paddingTop: '1.5rem' }}>
            <p style={desktopTextStyle}>{paragraphRight}</p>
          </div>

          {/* Bottom: 2 containers (1) About+photo (2) Experiences+Education */}
          <div style={{ gridColumn: '1 / 4', marginTop: '9rem' }}>
            <p style={desktopLabelStyle}>About</p>
            <img
              src={aboutMain}
              alt="About"
              style={{
                width: '100%',
                aspectRatio: '313 / 476',
                height: 'auto',
                display: 'block',
                objectFit: 'cover',
                marginTop: '0.5rem'
              }}
            />
          </div>

          <div style={{ gridColumn: '7 / 13', marginTop: '9rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', columnGap: '1.25rem' }}>
              <div style={{ gridColumn: '1 / 4' }}>
                <p style={desktopLabelStyle}>Experiences</p>
              </div>
              <div style={{ gridColumn: '4 / 7' }}>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {experiences.map((item) => (
                    <li key={item} style={desktopTextStyle}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', columnGap: '1.25rem', marginTop: '5rem' }}>
              <div style={{ gridColumn: '1 / 4' }}>
                <p style={desktopLabelStyle}>Education</p>
              </div>
              <div style={{ gridColumn: '4 / 7' }}>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {education.map((item) => (
                    <li key={item} style={desktopTextStyle}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile (<= md): mesmo grid-12, margem 1rem */}
      <div className="md:hidden">
        <div className="grid-12">
          <div style={{ gridColumn: '1 / 7' }}>
            <p style={mobileTextStyle}>{paragraphLeft}</p>
            <p style={{ ...mobileTextStyle, marginTop: '2rem' }}>{paragraphRight}</p>
          </div>

          {/* About + imagem: col 1-4 label, 4-7 image */}
          <div style={{ gridColumn: '1 / 4', marginTop: '5rem' }}>
            <p style={mobileTextStyle}>About</p>
          </div>
          <div style={{ gridColumn: '4 / 7', marginTop: '5rem' }}>
            <img
              src={aboutMain}
              alt="About"
              style={{
                width: '100%',
                aspectRatio: '313 / 476',
                height: 'auto',
                display: 'block',
                objectFit: 'cover',
                marginTop: '0.5rem'
              }}
            />
          </div>

          {/* Experiences: col 1-4 label, 4-7 list */}
          <div style={{ gridColumn: '1 / 4', marginTop: '3rem' }}>
            <p style={mobileTextStyle}>Experiences</p>
          </div>
          <div style={{ gridColumn: '4 / 7', marginTop: '3rem' }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {experiences.map((item) => (
                <li key={item} style={mobileTextStyle}>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Education: col 1-4 label, 4-7 list */}
          <div style={{ gridColumn: '1 / 4', marginTop: '2.5rem' }}>
            <p style={mobileTextStyle}>Education</p>
          </div>
          <div style={{ gridColumn: '4 / 7', marginTop: '2.5rem' }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {education.map((item) => (
                <li key={item} style={mobileTextStyle}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export default About
