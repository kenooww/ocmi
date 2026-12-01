import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Anchor, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, FileCheck, Globe2,
    Mail, MapPin, Menu, Monitor, Pause, Phone, Play, Search, ShieldCheck, Ship, UsersRound, X,
} from 'lucide-react';
import '../../css/homepage.css';

const benefits = [
    [Monitor, 'Easy online application'],
    [ShieldCheck, 'Secure Gmail sign-in'],
    [UsersRound, 'Join our growing team'],
];

const slides = [
    { image: '/images/homepage/cargo-vessel.jpg', title: 'Vessels in port', alt: 'Container vessels alongside cranes at a working port' },
    { image: '/images/homepage/container-port.jpg', title: 'Container terminals', alt: 'Aerial view of shipping containers at a cargo terminal' },
    { image: '/images/homepage/horizon.jpg', title: 'Open waters', alt: 'Ocean waves stretching toward the horizon' },
];

const applicationSteps = [
    [Mail, 'Sign in with Gmail', 'Use the same seafarer portal whether you are applying for the first time or returning.'],
    [FileCheck, 'Complete your profile', 'Add your rank, sea service, certificates, and supporting documents.'],
    [Ship, 'Keep your profile current', 'Return to the portal to update your application as your experience changes.'],
];

function Brand({ name, logo }) {
    const alphaOmega = name.match(/^(Alpha Omega)\s+(.+)$/i);
    return (
        <>
            <span className="home-brand-mark">
                {logo ? <img src={logo} alt="" /> : <Anchor aria-hidden="true" />}
            </span>
            <span className="home-brand-name">
                <strong>{alphaOmega?.[1] ?? name}</strong>
                {alphaOmega && <small>{alphaOmega[2]}</small>}
            </span>
        </>
    );
}

function HeroCarousel({ children }) {
    const [active, setActive] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setPlaying(!preference.matches);
        update();
        preference.addEventListener('change', update);
        return () => preference.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (!playing || hovered) return;
        const timer = window.setInterval(() => {
            if (!document.hidden) setActive((current) => (current + 1) % slides.length);
        }, 5500);
        return () => window.clearInterval(timer);
    }, [playing, hovered]);

    const select = (index) => {
        setPlaying(false);
        setActive((index + slides.length) % slides.length);
    };

    return (
        <section id="seafarers" className="home-hero home-carousel" aria-labelledby="home-hero-title"
            onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
            <div className="home-carousel-images" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
                {slides.map((slide, index) => (
                    <div className={`home-carousel-slide ${active === index ? 'is-active' : ''}`} key={slide.image}
                        role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}`} aria-hidden={index !== active}>
                        <img src={slide.image} alt={slide.alt} fetchPriority={index === 0 ? 'high' : 'low'} />
                    </div>
                ))}
            </div>
            <div className="home-container home-hero-content">{children}</div>
            <div className="home-container home-carousel-controls" role="group" aria-label="Maritime photo carousel controls"
                onFocusCapture={(event) => {
                    if (event.target.matches(':focus-visible')) setPlaying(false);
                }}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                        event.preventDefault();
                        select(active + (event.key === 'ArrowLeft' ? -1 : 1));
                    }
                }}>
                <div className="home-carousel-dots" role="group" aria-label="Choose a photo">
                    {slides.map((slide, index) => (
                        <button type="button" key={slide.image} onClick={() => select(index)}
                            aria-label={`Show ${slide.title.toLowerCase()}`} aria-pressed={active === index} />
                    ))}
                </div>
                <div className="home-carousel-buttons">
                    <button type="button" onClick={() => setPlaying((current) => !current)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}>
                        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                    </button>
                    <button type="button" onClick={() => select(active - 1)} aria-label="Previous slide"><ChevronLeft size={20} aria-hidden="true" /></button>
                    <button type="button" onClick={() => select(active + 1)} aria-label="Next slide"><ChevronRight size={20} aria-hidden="true" /></button>
                </div>
            </div>
        </section>
    );
}

const jobProps = ['jobPostings', 'jobSearch'];

function JobOpenings({ jobPostings, jobSearch, portal }) {
    const [search, setSearch] = useState(jobSearch);
    const { data: postings, total, from, to, current_page, last_page, prev_page_url, next_page_url, path } = jobPostings;

    useEffect(() => setSearch(jobSearch), [jobSearch]);

    const submitSearch = (value) => {
        const filter = value.trim();
        setSearch(filter);
        router.get(path, filter ? { jobs_search: filter } : {}, { only: jobProps, preserveState: true, preserveScroll: true });
    };

    const focusResults = () => {
        const heading = document.getElementById('home-jobs-title');
        heading?.focus({ preventScroll: true });
        document.getElementById('jobs')?.scrollIntoView();
    };

    return (
        <section id="jobs" className="home-jobs" aria-labelledby="home-jobs-title">
            <div className="home-section home-container">
                <div className="home-section-heading home-jobs-heading">
                    <div>
                        <h2 id="home-jobs-title" tabIndex={-1}>Job openings</h2>
                        <p role="status">
                            {total > 0 && from
                                ? `Showing ${from}–${to} of ${total} ${jobSearch ? 'matching' : 'open'} ${total === 1 ? 'posting' : 'postings'}`
                                : jobSearch ? 'No matching openings' : null}
                        </p>
                    </div>
                    <a className="home-button home-button-outline" href="#apply">How to apply <ArrowRight size={16} aria-hidden="true" /></a>
                </div>
                <form className="home-jobs-search" role="search" aria-label="Search job openings"
                    action={path} onSubmit={(event) => { event.preventDefault(); submitSearch(search); }}>
                    <div className="home-jobs-search-field">
                        <label htmlFor="home-job-search" className="sr-only">Search by rank or job description</label>
                        <Search size={18} aria-hidden="true" />
                        <input id="home-job-search" name="jobs_search" type="search" placeholder="Search by rank or job description"
                            maxLength={120} value={search} onChange={(event) => setSearch(event.target.value)} />
                    </div>
                    <button type="submit" className="home-button home-jobs-search-submit">Search</button>
                    {jobSearch && <button type="button" className="home-text-link" onClick={() => submitSearch('')}>Clear search</button>}
                </form>
                {postings.length > 0 ? (
                    <div className="home-job-grid">
                        {postings.map((posting) => (
                            <article className="home-job" key={posting.id}>
                                <div className="home-job-meta">
                                    <span className="home-job-icon"><Ship size={22} strokeWidth={1.65} aria-hidden="true" /></span>
                                    {posting.available_slots != null && (
                                        <span className="home-job-slots">
                                            {posting.available_slots} {posting.available_slots === 1 ? 'slot' : 'slots'} available
                                        </span>
                                    )}
                                </div>
                                <h3>{posting.rank_name}</h3>
                                <p>{posting.description}</p>
                                <div className="home-job-action">
                                    <Link href={portal} className="home-button home-button-light"
                                        aria-label={`Apply via the seafarer portal for ${posting.rank_name}`}>
                                        Apply via portal <ArrowUpRight size={16} aria-hidden="true" />
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="home-jobs-empty">
                        <span className="home-job-icon"><Ship size={24} strokeWidth={1.65} aria-hidden="true" /></span>
                        <p>{total > 0 ? 'There are no openings on this page.' : jobSearch
                            ? 'No open positions match your search.'
                            : 'There are no open positions right now.'}</p>
                    </div>
                )}
                {(prev_page_url || next_page_url) && (
                    <nav className="home-jobs-pagination" aria-label="Job opening pages">
                        {prev_page_url ? (
                            <Link href={prev_page_url} only={jobProps} preserveState preserveScroll onSuccess={focusResults}
                                className="home-button home-button-outline">
                                <ChevronLeft size={16} aria-hidden="true" /> Previous
                            </Link>
                        ) : <button type="button" className="home-button home-button-outline" disabled>Previous</button>}
                        <span>Page {current_page} of {last_page}</span>
                        {next_page_url ? (
                            <Link href={next_page_url} only={jobProps} preserveState preserveScroll onSuccess={focusResults}
                                className="home-button home-button-outline">
                                Next <ChevronRight size={16} aria-hidden="true" />
                            </Link>
                        ) : <button type="button" className="home-button home-button-outline" disabled>Next</button>}
                    </nav>
                )}
            </div>
        </section>
    );
}

export default function Homepage({ jobPostings, jobSearch }) {
    const { companySettings: company = {} } = usePage().props;
    const [menuOpen, setMenuOpen] = useState(false);
    const name = company.company_name || 'ALPHA OMEGA CREWING MANAGEMENT INC';
    const logo = company.logo_url;
    const portal = route('seafarers.entry');
    const inquiry = route('inquiry.create');
    const navigation = [
        ['Job openings', '#jobs'],
        ['How to apply', '#apply'],
        ['About us', '#about'],
        ['Contact', '#contact'],
    ];

    return (
        <div className="homepage">
            <Head title={`Home | ${name}`}>
                <meta name="description" content={`Explore maritime job openings and apply online with ${name}.`} />
            </Head>
            <a className="home-skip" href="#main">Skip to content</a>
            <header className="home-header">
                <div className="home-container home-header-inner">
                    <Link href={route('homepage')} className="home-brand" aria-label={`${name} home`}>
                        <Brand name={name} logo={logo} />
                    </Link>
                    <button className="home-menu-toggle" type="button" onClick={() => setMenuOpen((open) => !open)}
                        aria-expanded={menuOpen} aria-controls="home-main-nav" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>
                        {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
                    </button>
                    <nav id="home-main-nav" className={`home-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
                        {navigation.map(([label, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
                        <Link href={portal} className="home-button home-button-outline" onClick={() => setMenuOpen(false)}>
                            Seafarer portal <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                    </nav>
                </div>
            </header>

            <main id="main">
                <HeroCarousel>
                    <div className="home-hero-copy">
                        <h1 id="home-hero-title"><span>Now accepting</span> Applications</h1>
                        <p className="home-hero-ribbon">Apply online <span aria-hidden="true">—</span> fast &amp; easy</p>
                        <p className="home-intro">Take the next step in your maritime career. Submit your application through our seafarer portal.</p>
                        <ul className="home-benefits">
                            {benefits.map(([Icon, label]) => (
                                <li key={label}><span><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span>{label}</li>
                            ))}
                        </ul>
                        <div className="home-actions">
                            <Link className="home-button home-button-light" href={portal}>Apply now <ArrowUpRight size={18} aria-hidden="true" /></Link>
                            <a className="home-text-link" href="#jobs">View job openings <ArrowRight size={17} aria-hidden="true" /></a>
                        </div>
                    </div>
                </HeroCarousel>

                <div className="home-apply-band">
                    <div className="home-container home-apply-band-inner">
                        <Globe2 size={46} strokeWidth={1.3} aria-hidden="true" />
                        <div><strong>Apply online</strong><p>New and returning seafarers use the same portal.</p></div>
                        <Link href={portal} className="home-button home-button-light">
                            Open seafarer portal <ArrowUpRight size={18} aria-hidden="true" />
                        </Link>
                    </div>
                </div>

                <JobOpenings jobPostings={jobPostings} jobSearch={jobSearch} portal={portal} />

                <section id="apply" className="home-application" aria-labelledby="home-apply-title">
                    <div className="home-section home-container">
                        <div className="home-section-heading">
                            <h2 id="home-apply-title">How to apply</h2>
                            <Link className="home-text-link" href={portal}>Start your application <ArrowUpRight size={17} aria-hidden="true" /></Link>
                        </div>
                        <div className="home-steps">
                            {applicationSteps.map(([Icon, title, description]) => (
                                <article key={title}>
                                    <Icon size={25} strokeWidth={1.65} aria-hidden="true" />
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="about" className="home-section home-container home-about" aria-labelledby="home-about-title">
                    <img src="/images/homepage/cargo-vessel.jpg" alt="Container vessels at a working port" width="1200" height="800" loading="lazy" />
                    <div>
                        <h2 id="home-about-title">About us</h2>
                        <p>{name} connects seafarers with maritime opportunities. Our online application brings your experience, credentials, and sea-service records together in one profile.</p>
                        <a className="home-text-link" href="#contact">Get in touch <ArrowRight size={17} aria-hidden="true" /></a>
                    </div>
                </section>

                <section id="contact" className="home-contact" aria-labelledby="home-contact-title">
                    <div className="home-section home-container home-contact-inner">
                        <div>
                            <h2 id="home-contact-title">Contact us</h2>
                            <p>{name}</p>
                            <Link className="home-button home-button-light" href={inquiry}>Send an inquiry <ArrowUpRight size={18} aria-hidden="true" /></Link>
                        </div>
                        {(company.address || company.email || company.phone) && (
                            <address>
                                {company.address && <div><MapPin size={18} aria-hidden="true" /><span>{company.address}</span></div>}
                                {company.email && <a href={`mailto:${company.email}`}><Mail size={18} aria-hidden="true" />{company.email}</a>}
                                {company.phone && <a href={`tel:${company.phone.replace(/[^+\d]/g, '')}`}><Phone size={18} aria-hidden="true" />{company.phone}</a>}
                            </address>
                        )}
                    </div>
                </section>
            </main>

            <footer className="home-container home-footer">
                <Link href={route('homepage')} className="home-brand" aria-label={`${name} home`}><Brand name={name} logo={logo} /></Link>
                <p>© {new Date().getFullYear()} {name}.</p>
            </footer>
        </div>
    );
}
