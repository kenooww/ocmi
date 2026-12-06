import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });
const headingCell = 'border border-slate-300 px-2 py-2 text-left font-semibold';
const bodyCell = 'break-words border border-slate-300 px-2 py-2 align-top';

export default function JobPostingPrint({ posting, endorsements }) {
    const { companySettings: company = {} } = usePage().props;

    return (
        <main className="min-h-screen bg-slate-100 p-4 text-slate-900 sm:p-8 print:min-h-0 print:bg-white print:p-0">
            <Head title={`Print job posting | ${posting.rank_name}`} />
            <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
                <Link href={route('admin.job-postings.endorsements.index', posting.id)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#1F6F5C] hover:underline">
                    <ArrowLeft size={16} aria-hidden="true" /> Back to job details
                </Link>
                <button type="button" onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded bg-[#1F6F5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175747]">
                    <Printer size={16} aria-hidden="true" /> Print job posting
                </button>
            </div>
            <article className="mx-auto max-w-4xl bg-white p-5 shadow-sm sm:p-8 print:max-w-none print:p-0 print:shadow-none">
                <header className="border-b border-slate-300 pb-4 text-center print:break-inside-avoid print:border-black">
                    <div className="flex items-center justify-center gap-3">
                        {company.logo_url && <img src={company.logo_url} alt="" className="h-12 w-12 shrink-0 object-contain" />}
                        <div className="min-w-0 break-words">
                            <p className="text-base font-bold uppercase">{company.company_name}</p>
                            {company.address && <p className="mt-0.5 text-sm">{company.address}</p>}
                        </div>
                    </div>
                    <h1 className="mt-4 text-xl font-semibold">Job Posting</h1>
                    <p className="mt-1 break-words text-base font-medium">{posting.rank_name}</p>
                </header>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 print:grid-cols-4">
                    <div><dt className="font-semibold">Principal</dt><dd className="break-words">{posting.principal?.principal_name ?? 'Not set'}</dd></div>
                    <div><dt className="font-semibold">Status</dt><dd>{posting.is_open ? 'Open' : 'Closed'}</dd></div>
                    <div><dt className="font-semibold">Available slots</dt><dd>{posting.available_slots ?? 'Not set'}</dd></div>
                    <div><dt className="font-semibold">Date created</dt><dd>{posting.created_at ? dateFormat.format(new Date(posting.created_at)) : '—'}</dd></div>
                </dl>
                <h2 className="mt-6 font-semibold print:break-after-avoid">Job description</h2>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{posting.description}</p>

                <h2 id="printed-endorsements" className="mb-2 mt-6 font-semibold print:break-after-avoid">Endorsed seafarers ({endorsements.length})</h2>
                {endorsements.length ? (
                    <table aria-labelledby="printed-endorsements" className="w-full table-fixed border-collapse text-xs sm:text-sm">
                        <thead className="bg-slate-50 print:table-header-group print:bg-white">
                            <tr>
                                <th scope="col" className={headingCell}>Seafarer</th>
                                <th scope="col" className={headingCell}>Applied rank</th>
                                <th scope="col" className={headingCell}>Principal</th>
                                <th scope="col" className={headingCell}>Endorsement date</th>
                                <th scope="col" className={headingCell}>Endorsed by</th>
                            </tr>
                        </thead>
                        <tbody>
                            {endorsements.map((entry) => (
                                <tr key={entry.id} className="print:break-inside-avoid">
                                    <th scope="row" className={`${bodyCell} text-left font-medium`}>{entry.seafarer_name}</th>
                                    <td className={bodyCell}>{entry.applied_rank}</td>
                                    <td className={bodyCell}>{entry.principal_name ?? 'Not recorded'}</td>
                                    <td className={bodyCell}>{dateFormat.format(new Date(entry.endorsement_date ?? entry.endorsed_at))}</td>
                                    <td className={bodyCell}>{entry.endorser?.name ?? '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : <p className="text-sm">No seafarers have been endorsed for this posting.</p>}
            </article>
        </main>
    );
}
