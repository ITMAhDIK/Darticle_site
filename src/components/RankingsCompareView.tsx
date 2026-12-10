import { useEffect, useState } from 'react';
import { ExternalLink, GitCompare } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { DomainSlug, Person } from '../types/darticle';

const DOMAIN_LABELS: Record<DomainSlug, string> = {
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
};

interface CompareItem {
  person: Person;
  contentCount: number;
  relationshipCount: number;
  positions: Array<{
    id: string;
    topicNameFa: string;
    stance: string;
    summaryFa: string;
    sourceUrl: string;
  }>;
}

interface RankingsCompareViewProps {
  people: Person[];
  initialCompareIds: string[];
  onSelectPerson: (personId: string) => void;
}

export function RankingsCompareView({
  people,
  initialCompareIds,
  onSelectPerson,
}: RankingsCompareViewProps) {
  const [subTab, setSubTab] = useState<'wealth' | 'compare'>(
    initialCompareIds.length >= 2 ? 'compare' : 'wealth'
  );
  const [personA, setPersonA] = useState(initialCompareIds[0] || 'warren-buffett');
  const [personB, setPersonB] = useState(initialCompareIds[1] || 'howard-marks');
  const [compareData, setCompareData] = useState<CompareItem[]>([]);

  useEffect(() => {
    if (initialCompareIds.length >= 2) {
      setPersonA(initialCompareIds[0]);
      setPersonB(initialCompareIds[1]);
      setSubTab('compare');
    }
  }, [initialCompareIds]);

  useEffect(() => {
    if (subTab !== 'compare') return;
    apiFetch<{ items: CompareItem[] }>(
      `/api/v1/people/compare?ids=${encodeURIComponent(`${personA},${personB}`)}`
    ).then((res) => setCompareData(res.items));
  }, [subTab, personA, personB]);

  const rankedList = [...people]
    .filter((p) => p.verificationStatus === 'verified')
    .sort((a, b) => (b.netWorthUsdBillions ?? -1) - (a.netWorthUsdBillions ?? -1))
    .slice(0, 40);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div>
          <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
            رتبه‌بندی ثروت و سابقه · مقایسه متفکران
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
            تمامی داده‌های ثروت، سن و سابقه بر اساس منابع مستند نمایش داده می‌شوند و مقادیر تاییدنشده با برچسب «یافت نشد» مشخص می‌گردند.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('wealth')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              subTab === 'wealth'
                ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                : 'text-[#57534E] dark:text-[#9CA3AF]'
            }`}
          >
            جدول ثروت و تجربه
          </button>
          <button
            type="button"
            onClick={() => setSubTab('compare')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subTab === 'compare'
                ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                : 'text-[#57534E] dark:text-[#9CA3AF]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>مقایسه دوتایی</span>
          </button>
        </div>
      </div>

      {subTab === 'wealth' ? (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[#E5E0D8] dark:border-[#1F2937] text-[#57534E] dark:text-[#9CA3AF]">
              <tr>
                <th className="py-3 px-4 font-semibold">#</th>
                <th className="py-3 px-4 font-semibold">متفکر</th>
                <th className="py-3 px-4 font-semibold">حوزه</th>
                <th className="py-3 px-4 font-semibold">سن</th>
                <th className="py-3 px-4 font-semibold">سابقه سرمایه‌گذاری</th>
                <th className="py-3 px-4 font-semibold">ثروت برآوردی</th>
                <th className="py-3 px-4 font-semibold">منبع و تاریخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#1F2937]">
              {rankedList.map((p, idx) => (
                <tr key={p.id} className="hover:bg-[#F9F7F3] dark:hover:bg-[#182235]/50">
                  <td className="py-3 px-4 font-mono-tabular text-[#78716C]">{idx + 1}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onSelectPerson(p.id)}
                      className="font-bold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700"
                    >
                      {p.nameFa}
                    </button>
                    <div className="text-[11px] text-[#57534E] dark:text-[#9CA3AF]">{p.titleFa}</div>
                  </td>
                  <td className="py-3 px-4">{p.domains.map((d) => DOMAIN_LABELS[d] ?? d).join('، ')}</td>
                  <td className="py-3 px-4 tabular-nums">{p.age !== null ? `${p.age} سال` : 'یافت نشد'}</td>
                  <td className="py-3 px-4 tabular-nums">
                    {p.investmentExperienceYears !== null ? `${p.investmentExperienceYears} سال` : 'یافت نشد'}
                  </td>
                  <td className="py-3 px-4 font-semibold tabular-nums">
                    {p.netWorthUsdBillions !== null ? `${p.netWorthUsdBillions.toFixed(1)}B$` : 'یافت نشد'}
                  </td>
                  <td className="py-3 px-4 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
                    {p.netWorthProvenance?.sourceName ? (
                      <div className="flex items-center gap-1.5">
                        <span>{p.netWorthProvenance.sourceName}</span>
                        {p.netWorthProvenance.sourceUrl && (
                          <a
                            href={p.netWorthProvenance.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`منبع ثروت ${p.nameFa}`}
                            className="text-blue-700 dark:text-blue-400"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ) : (
                      'یافت نشد'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-4">
            <div className="min-w-0">
              <label htmlFor="cmp-a" className="block text-xs font-medium mb-1">متفکر اول</label>
              <select
                id="cmp-a"
                value={personA}
                onChange={(e) => setPersonA(e.target.value)}
                className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                {people.map((p) => (
                  <option key={p.id} value={p.id}>{p.nameFa} ({p.name})</option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="cmp-b" className="block text-xs font-medium mb-1">متفکر دوم</label>
              <select
                id="cmp-b"
                value={personB}
                onChange={(e) => setPersonB(e.target.value)}
                className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                {people.map((p) => (
                  <option key={p.id} value={p.id}>{p.nameFa} ({p.name})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {compareData.map(({ person, contentCount, relationshipCount, positions }) => (
              <div
                key={person.id}
                className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 sm:p-6 space-y-4 text-xs"
              >
                <div className="pb-3 border-b border-[#E5E0D8] dark:border-[#1F2937]">
                  <button
                    type="button"
                    onClick={() => onSelectPerson(person.id)}
                    className="text-lg font-bold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700"
                  >
                    {person.nameFa}
                  </button>
                  <div className="text-[#57534E] dark:text-[#9CA3AF] mt-0.5">{person.titleFa}</div>
                </div>

                <dl className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-[#78716C]">حوزه‌ها</dt>
                    <dd className="font-semibold mt-0.5">{person.domains.map((d) => DOMAIN_LABELS[d] ?? d).join('، ')}</dd>
                  </div>
                  <div>
                    <dt className="text-[#78716C]">سن / ملیت</dt>
                    <dd className="font-semibold mt-0.5 tabular-nums">
                      {person.age ?? 'یافت نشد'} {person.nationality ? `· ${person.nationality}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#78716C]">ثروت برآوردی</dt>
                    <dd className="font-semibold mt-0.5 tabular-nums">
                      {person.netWorthUsdBillions !== null ? `${person.netWorthUsdBillions.toFixed(1)}B$` : 'یافت نشد'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#78716C]">فعالیت در شبکه و محتوا</dt>
                    <dd className="font-semibold mt-0.5 tabular-nums">
                      {contentCount} سند · {relationshipCount} پیوند
                    </dd>
                  </div>
                </dl>

                {person.investmentProfile?.isInvestor && (
                  <div className="pt-3 border-t border-[#E5E0D8]/60 dark:border-[#1F2937]">
                    <div className="font-semibold mb-1">فلسفه سرمایه‌گذاری</div>
                    <p className="text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                      {person.investmentProfile.philosophyFa}
                    </p>
                  </div>
                )}

                <div className="pt-3 border-t border-[#E5E0D8]/60 dark:border-[#1F2937]">
                  <div className="font-semibold mb-1.5">مواضع کلیدی موضوعی</div>
                  {positions.length === 0 ? (
                    <p className="text-[#78716C]">موضعی ثبت نشده است.</p>
                  ) : (
                    <ul className="space-y-2">
                      {positions.map((pos) => (
                        <li key={pos.id}>
                          <span className="font-semibold text-blue-700 dark:text-blue-400">{pos.topicNameFa}: </span>
                          <span>{pos.summaryFa}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
