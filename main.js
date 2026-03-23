import * as d3 from 'd3';
import rawCsv from './dataset.csv?raw';

const data    = d3.csvParse(rawCsv, d3.autoType);
const today   = data[data.length - 1];

const score    = today.recovery_score;
const hrv      = today.hrv;
const hrvBase  = today.hrv_baseline;
const rhr      = today.resting_heart_rate;
const rhrBase  = today.rhr_baseline;
const strain   = today.day_strain;
const sleepH   = today.sleep_hours;
const sleepEff = today.sleep_efficiency;
const light    = today.light_sleep_hours;
const rem      = today.rem_sleep_hours;
const deep     = today.deep_sleep_hours;
const awake    = Math.max(0, sleepH - light - rem - deep);
const respRate = today.respiratory_rate;
const skinTemp = today.skin_temp_deviation;

const hrvDelta = (((hrv - hrvBase) / hrvBase) * 100).toFixed(1);
const rhrDelta = (rhr - rhrBase).toFixed(1);

const arcColor   = score >= 67 ? '#1D9E75' : score >= 34 ? '#BA7517' : '#E24B4A';
const arcLabel   = score >= 67 ? 'Good · ready to train' : score >= 34 ? 'Moderate · listen to body' : 'Low · take it easy';
const tau        = 2 * Math.PI;
const W          = 300;
const BG         = '#f5f5f5';
const TEXT       = '#1a1a1a';
const MUTED      = '#888';
const app        = d3.select('#app');

//  1. Recovery arc
{
  const cx = 150, cy = 150, r = 110, sw = 14;
  const arc = d3.arc().innerRadius(r - sw).outerRadius(r).startAngle(0).cornerRadius(6);
  const svg = app.append('svg').attr('width', W).attr('height', W);

  // bg ring
  svg.append('path').datum({ endAngle: tau })
    .attr('d', arc).attr('fill', '#e0e0e0').attr('transform', `translate(${cx},${cy})`);

  // fill
  svg.append('path').datum({ endAngle: 0 })
    .attr('fill', arcColor).attr('transform', `translate(${cx},${cy})`)
    .transition().duration(1200).ease(d3.easeCubicOut)
    .attrTween('d', function () {
      const i = d3.interpolate(0, tau * score / 100);
      return t => arc({ endAngle: i(t) });
    });

  svg.append('text').attr('x', cx).attr('y', cy - 10)
    .attr('text-anchor', 'middle').attr('font-size', 52).attr('font-weight', '600')
    .attr('fill', TEXT).attr('font-family', 'sans-serif').text(Math.round(score));

  svg.append('text').attr('x', cx).attr('y', cy + 18)
    .attr('text-anchor', 'middle').attr('font-size', 13).attr('letter-spacing', '3')
    .attr('fill', arcColor).attr('font-family', 'sans-serif').text('RECOVERY');

  svg.append('text').attr('x', cx).attr('y', cy + 40)
    .attr('text-anchor', 'middle').attr('font-size', 12)
    .attr('fill', '#7F77DD').attr('font-family', 'sans-serif').text(arcLabel);
}

//  2. HRV + RHR cards
{
  const cards = [
    { label: 'HRV',        value: hrv.toFixed(0), unit: 'ms',  sub: `${hrvDelta >= 0 ? '+' : ''}${hrvDelta}% vs baseline`, subColor: hrvDelta >= 0 ? '#1D9E75' : '#E24B4A' },
    { label: 'Resting HR', value: rhr.toFixed(0), unit: 'bpm', sub: `${rhrDelta > 0 ? '+' : ''}${rhrDelta} vs baseline`,   subColor: rhrDelta <= 0 ? '#1D9E75' : '#E24B4A' },
  ];
  const cW = 148, cH = 90, gap = 4;
  const svg = app.append('svg').attr('width', cW * 2 + gap).attr('height', cH);

  cards.forEach((card, i) => {
    const x = i * (cW + gap);
    const g = svg.append('g').attr('transform', `translate(${x},0)`);
    g.append('rect').attr('width', cW).attr('height', cH).attr('rx', 12).attr('fill', BG).attr('stroke', '#ddd').attr('stroke-width', 1);
    g.append('text').attr('x', cW / 2).attr('y', 24).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', MUTED).attr('font-family', 'sans-serif').text(card.label);
    g.append('text').attr('x', cW / 2 - 8).attr('y', 54).attr('text-anchor', 'end').attr('font-size', 28).attr('font-weight', '600').attr('fill', TEXT).attr('font-family', 'sans-serif').text(card.value);
    g.append('text').attr('x', cW / 2 - 4).attr('y', 54).attr('text-anchor', 'start').attr('font-size', 14).attr('fill', TEXT).attr('font-family', 'sans-serif').text(card.unit);
    g.append('text').attr('x', cW / 2).attr('y', 74).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', card.subColor).attr('font-family', 'sans-serif').text(card.sub);
  });
}

//  3. Sleep last night
{
  const cardH = 95, pad = 16;
  const svg = app.append('svg').attr('width', W).attr('height', cardH);
  svg.append('rect').attr('width', W).attr('height', cardH).attr('rx', 12).attr('fill', BG).attr('stroke', '#ddd').attr('stroke-width', 1);

  svg.append('text').attr('x', pad).attr('y', 22)
    .attr('font-size', 10).attr('font-weight', '600').attr('letter-spacing', '2')
    .attr('fill', MUTED).attr('font-family', 'sans-serif').text('SLEEP LAST NIGHT');

  const barY = 30, barH = 10, barX = pad, barW = W - pad * 2;
  const total = light + rem + deep + awake;
  const segs = [
    { hours: light, color: '#85B7EB' },
    { hours: rem,   color: '#7F77DD' },
    { hours: deep,  color: '#378ADD' },
    { hours: awake, color: '#ccc' },
  ];
  let cx2 = barX;
  segs.forEach((s, i) => {
    const w = (s.hours / total) * barW;
    const rx = i === 0 ? 5 : i === segs.length - 1 ? 5 : 0;
    svg.append('rect').attr('x', cx2).attr('y', barY).attr('width', w).attr('height', barH).attr('fill', s.color);
    cx2 += w;
  });

  const legends = [
    { label: 'Light', color: '#85B7EB' },
    { label: 'REM',   color: '#7F77DD' },
    { label: 'Deep',  color: '#378ADD' },
    { label: 'Awake', color: '#ccc' },
  ];
  let lx = pad;
  legends.forEach(l => {
    svg.append('rect').attr('x', lx).attr('y', 50).attr('width', 8).attr('height', 8).attr('rx', 2).attr('fill', l.color);
    svg.append('text').attr('x', lx + 11).attr('y', 59).attr('font-size', 10).attr('fill', MUTED).attr('font-family', 'sans-serif').text(l.label);
    lx += 58;
  });

  const totalHours = Math.floor(sleepH);
  const totalMins  = Math.round((sleepH - totalHours) * 60);
  svg.append('text').attr('x', W - pad).attr('y', 59)
    .attr('text-anchor', 'end').attr('font-size', 12).attr('font-weight', '600')
    .attr('fill', TEXT).attr('font-family', 'sans-serif')
    .text(`${totalHours}h ${totalMins}m`);
  svg.append('text').attr('x', W - pad).attr('y', 76)
    .attr('text-anchor', 'end').attr('font-size', 11).attr('fill', '#1D9E75').attr('font-family', 'sans-serif')
    .text(`${Math.round(sleepEff)}%`);
}

//  4. Day strain
{
  const cardH = 80, pad = 16;
  const svg = app.append('svg').attr('width', W).attr('height', cardH);
  svg.append('rect').attr('width', W).attr('height', cardH).attr('rx', 12).attr('fill', BG).attr('stroke', '#ddd').attr('stroke-width', 1);

  svg.append('text').attr('x', pad).attr('y', 22)
    .attr('font-size', 10).attr('font-weight', '600').attr('letter-spacing', '2')
    .attr('fill', MUTED).attr('font-family', 'sans-serif').text('DAY STRAIN');

  const trackY = 32, trackH = 8, trackX = pad, trackW = W - pad * 2;
  svg.append('rect').attr('x', trackX).attr('y', trackY).attr('width', trackW).attr('height', trackH).attr('rx', 4).attr('fill', '#e0e0e0');
  svg.append('rect').attr('x', trackX).attr('y', trackY).attr('width', 0).attr('height', trackH).attr('rx', 4).attr('fill', '#BA7517')
    .transition().duration(900).ease(d3.easeCubicOut)
    .attr('width', (strain / 21) * trackW);

  svg.append('text').attr('x', pad).attr('y', 62)
    .attr('font-size', 12).attr('font-weight', '600').attr('fill', '#BA7517').attr('font-family', 'sans-serif')
    .text(`${strain.toFixed(1)} / 21`);

  const strainLabel = strain >= 14 ? 'strenuous' : strain >= 10 ? 'moderate' : 'light';
  svg.append('text').attr('x', W - pad).attr('y', 62)
    .attr('text-anchor', 'end').attr('font-size', 12).attr('fill', MUTED).attr('font-family', 'sans-serif')
    .text(strainLabel);
}

//  5. Body signals 
{
  const cardH = 100, pad = 16;
  const svg = app.append('svg').attr('width', W).attr('height', cardH);
  svg.append('rect').attr('width', W).attr('height', cardH).attr('rx', 12).attr('fill', BG).attr('stroke', '#ddd').attr('stroke-width', 1);

  svg.append('text').attr('x', pad).attr('y', 22)
    .attr('font-size', 10).attr('font-weight', '600').attr('letter-spacing', '2')
    .attr('fill', MUTED).attr('font-family', 'sans-serif').text('BODY SIGNALS');

  const signals = [
    { label: 'Resp. rate', value: `${respRate.toFixed(1)} brpm`, x: pad + 8 },
    { label: 'Skin temp',  value: `${skinTemp >= 0 ? '+' : ''}${skinTemp.toFixed(2)}°`, x: W / 2 + 16 },
  ];

  signals.forEach(s => {
    svg.append('rect').attr('x', s.x - 12).attr('y', 30).attr('width', W / 2 - 20).attr('height', 58).attr('rx', 10).attr('fill', '#ebebeb');
    svg.append('text').attr('x', s.x).attr('y', 48).attr('font-size', 10).attr('fill', MUTED).attr('font-family', 'sans-serif').text(s.label);
    svg.append('text').attr('x', s.x).attr('y', 74).attr('font-size', 22).attr('font-weight', '600').attr('fill', TEXT).attr('font-family', 'sans-serif').text(s.value);
  });
}