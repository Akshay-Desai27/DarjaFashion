import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Award, Shirt, Tv } from 'lucide-react';
import '../styles/about.css';

const kirtiLinks = [
  ['Instagram', 'https://www.instagram.com/kirtijadhav_official/'],
  ['Facebook', 'https://www.facebook.com/kirti.jadhav.56?mibextid=LQQJ4d'],
  ['LinkedIn', 'https://www.linkedin.com/in/kirti-jadhav-'],
];

const highlights = [
  { icon: Shirt, title: 'Marathi style', text: 'Graphic tees that celebrate the Marathi language.' },
  { icon: Tv, title: 'Seen on screen', text: 'Darja’s tees have appeared on Bigg Boss Marathi and Zee Marathi, and its traditional headwear has been featured on Star Pravah.' },
  { icon: Award, title: 'Nari Shakti recognition', text: 'Kirti received Nari Shakti recognition.' },
];

export default function About() {
  const page = useRef(null);

  useEffect(() => {
    const title = document.title;
    document.title = 'About Us | Darja Fashion';
    const cards = page.current.querySelectorAll('[data-about-reveal]');
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('about-in-view');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 }) : null;
    cards.forEach(card => observer?.observe(card));
    return () => {
      observer?.disconnect();
      document.title = title;
    };
  }, []);

  return (
    <div className="about-page" ref={page}>
      <header className="about-hero" aria-labelledby="about-title">
        <div className="container about-hero-layout">
          <div className="about-hero-copy">
            <p className="about-kicker">About Darja Fashion</p>
            <h1 id="about-title">Marathi roots.<br /><em>Modern style.</em></h1>
            <p>Founded in 2022 by Kirti Jadhav and Shubham Gaikwad, Darja brings Marathi language, design, and traditions into everyday fashion.</p>
            <a className="about-button" href="#about-founders">Meet the founders <ArrowDown size={18} aria-hidden="true" /></a>
          </div>
          <div className="about-hero-portraits" aria-hidden="true">
            <img src="/about/kirti-jadhav.webp" alt="" width="581" height="1306" />
            <img src="/about/shubham-gaikwad-beige.webp" alt="" width="820" height="1094" />
          </div>
        </div>
      </header>

      <section className="container about-founders" aria-labelledby="about-founders">
        <h2 id="about-founders" className="about-heading" data-about-reveal>Meet the founders</h2>

        <article className="about-founder" aria-labelledby="about-kirti" data-about-reveal>
          <div className="about-founder-portrait">
            <img src="/about/kirti-jadhav.webp" alt="Kirti Jadhav wearing a cream saree" width="581" height="1306" loading="lazy" decoding="async" />
          </div>
          <div className="about-founder-copy">
            <p className="about-kicker">Co-Founder &amp; CEO</p>
            <h3 id="about-kirti">Kirti Jadhav <span>Malkin</span></h3>
            <p>Kirti co-founded Darja Fashion to bring her own perspective to Marathi graphic tees.</p>
            <p>Her work earned Nari Shakti recognition. More than 400 resellers work with Kirti, and building opportunities for women through that network is part of her work at Darja.</p>
            <ul className="about-socials" aria-label="Kirti Jadhav’s social profiles">
              {kirtiLinks.map(([label, href]) => (
                <li key={label}><a href={href}>{label} <ArrowUpRight size={15} aria-hidden="true" /></a></li>
              ))}
            </ul>
          </div>
        </article>

        <article className="about-founder about-founder-reversed" aria-labelledby="about-shubham" data-about-reveal>
          <div className="about-founder-portrait">
            <img src="/about/shubham-gaikwad-beige.webp" alt="Shubham Gaikwad wearing a white shirt" width="820" height="1094" loading="lazy" decoding="async" />
          </div>
          <div className="about-founder-copy">
            <p className="about-kicker">Co-Founder &amp; CFO</p>
            <h3 id="about-shubham">Shubham Gaikwad <span>Malak</span></h3>
            <p>An engineer by profession and an entrepreneur, Shubham co-founded Darja in 2022. The brand gave him a way to bring his love of Marathi culture into fashion, from graphic T-shirts to traditional headwear.</p>
            <p>He brings his engineering background to the business while working with Kirti to give Marathi designs a place in everyday wardrobes.</p>
          </div>
        </article>
      </section>

      <section className="about-work" aria-labelledby="about-work-title">
        <div className="container">
          <h2 id="about-work-title" className="about-heading" data-about-reveal>Darja’s work and recognition</h2>
          <ul className="about-highlights">
            {highlights.map(({ icon: Icon, title, text }) => (
              <li key={title} data-about-reveal>
                <Icon size={26} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <div className="about-collections" data-about-reveal>
            <Link className="about-button" to="/adults">Shop Adults / Unisex <ArrowUpRight size={18} aria-hidden="true" /></Link>
            <Link className="about-button about-button-outline" to="/kids">Shop Kids <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
