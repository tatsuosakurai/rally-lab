(function (root) {
  const topics = [
    ['start', /anticipat(?:ion|ory)|reaction time|footwork/i],
    ['land', /split[- ]step|landing mechanics/i],
    ['target', /(?:attentional|external) focus|focus of attention/i],
    ['brake', /change[- ]of[- ]direction|deceleration|braking/i],
    ['shift', /postural (?:balance|control)|dynamic balance|weight transfer/i],
    ['chain', /kinetic[- ]chain|segmental coordination|trunk rotation/i],
  ];
  const query = 'SRC:MED AND TITLE:tennis AND HAS_ABSTRACT:Y AND NOT TITLE_ABS:"table tennis" AND NOT TITLE_ABS:"tennis elbow" AND (TITLE:"change of direction" OR TITLE:"split step" OR TITLE:"external focus" OR TITLE:"kinetic chain" OR TITLE:footwork OR TITLE:deceleration OR TITLE:"dynamic balance" OR TITLE:"attentional focus" OR TITLE:anticipat* OR TITLE:"trunk rotation" OR TITLE:"postural control" OR TITLE:"focus of attention" OR TITLE:"reaction time" OR TITLE:"kinetic-chain") sort_date:y';
  const url = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?' +
    new URLSearchParams({ query, format: 'json', pageSize: 50, resultType: 'core' });

  function papersFrom(data, today) {
    if (!Array.isArray(data?.resultList?.result)) throw new Error('検索結果の形式が違います');
    const papers = [];
    for (const row of data.resultList.result) {
      const { pmid, title, firstPublicationDate: date, abstractText: abstract } = row || {};
      if (row?.source !== 'MED' || !/^[1-9]\d{0,8}$/.test(pmid) || typeof pmid !== 'string') continue;
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || date > today || !Number.isFinite(Date.parse(date))) continue;
      if (typeof title !== 'string' || !/\btennis\b/i.test(title) || title.length > 300 || /[<>]/.test(title)) continue;
      if (typeof abstract !== 'string' || !abstract || row.isRetracted === 'Y' || /retracted publication/i.test(abstract)) continue;
      const types = row.pubTypeList?.pubType || [];
      if (!Array.isArray(types) || !types.some(type => /^journal article$/i.test(type)) || /preprint|retract|erratum|editorial/i.test(types.join())) continue;
      if (/table tennis|tennis elbow|retract|correction|injur|pain|surgery|rehab|case report|protocol|wheelchair|children|junior|\bu1[0-8]\b|under[- ]1[0-8]|adolescen|youth/i.test(title)) continue;
      const topic = topics.find(([, pattern]) => pattern.test(title));
      if (topic && !papers.some(item => item.drill === topic[0])) papers.push({ pmid, title, date, drill: topic[0] });
    }
    return papers;
  }

  async function search(today, request = fetch) {
    const response = await request(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('文献検索に失敗しました');
    return papersFrom(await response.json(), today);
  }

  function pick(papers, today) {
    if (!papers.length) return null;
    return papers[Math.floor(Date.parse(today) / 86400000 / 3) % papers.length];
  }

  const research = { papersFrom, search, pick };
  if (typeof module !== 'undefined') module.exports = research;
  else root.Research = research;
})(globalThis);
