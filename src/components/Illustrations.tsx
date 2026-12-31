export function TransitLines() {
  return <svg className="transit-lines" viewBox="0 0 490 300" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="2">
      <path d="M16 300v-40q0-20 20-20h72q20 0 20-20v-35q0-20 20-20h53q20 0 20-20v-24q0-20 20-20h43q20 0 20-20V55" strokeDasharray="4 6"/>
      <path d="M43 300v-28q0-15 15-15h75q18 0 18-18v-39q0-18 18-18h41q24 0 24-24v-24q0-18 18-18h40q23 0 23-23V52"/>
      <path d="M76 300v-19q0-12 12-12h68q21 0 21-21v-35q0-17 17-17h33q23 0 23-23v-28q0-16 16-16h42q26 0 26-26V52"/>
      <path d="M108 300v-9q0-10 10-10h61q25 0 25-25v-31q0-16 16-16h23q27 0 27-27v-26q0-14 14-14h38q31 0 31-31V55"/>
    </g>
    <g fill="currentColor"><circle cx="151" cy="200" r="4"/><circle cx="234" cy="134" r="4"/><circle cx="315" cy="93" r="4"/><circle cx="204" cy="256" r="4"/></g>
    <circle cx="221" cy="145" r="7" stroke="currentColor" strokeWidth="2"/>
  </svg>;
}

export function TransitIllustration({ type }: { type: 'bus' | 'train' }) {
  return <svg className="service-art" viewBox="0 0 260 150" fill="none" aria-hidden="true">
    <g stroke="#8eafbf" strokeWidth="1.3" opacity=".65">
      <path d="M8 112h245M15 118h228M24 105V75h15v30M40 105V61h18v44M62 105V72h20v33M89 105V49h24v56M96 49V37h10v12M118 105V68h18v37M142 105V59h20v46M169 105V76h17v29M193 105V65h21v40M221 105V79h20v26"/>
      <path d="M46 68h6m-6 8h6m-6 8h6m42-27h14m-14 8h14m-14 8h14m-14 8h14m40-16h9m-9 8h9m40 3h10m-10 8h10"/>
      <path d="M19 49q8-9 16 0m6-12q8-8 16 0M199 38q10-9 20 0" strokeLinecap="round"/>
    </g>
    {type === 'bus' ? <g transform="translate(46 46)" stroke="#176787" strokeWidth="2" strokeLinejoin="round">
      <path d="M8 15Q8 6 19 5l115-2q14 0 19 12l13 43v12q0 7-8 7H13q-9 0-9-9V26q0-8 4-11Z" fill="#f6fbfd"/>
      <path d="M8 17h143l11 36H6V26q0-5 2-9Z" fill="#c9e1ed"/>
      <path d="M18 22h23v24H16Zm29 0h24v24H47Zm30 0h24v24H77Zm30 0h21l7 24h-28Zm27 0h15l8 24h-16Z" fill="#f2f8fb"/>
      <path d="M7 56h155v10H6M18 9h117M133 51v22M145 52v21" />
      <path d="M4 61h8m145-2h8" strokeWidth="3"/>
      <circle cx="34" cy="75" r="10" fill="#f1f7fa"/><circle cx="34" cy="75" r="4" fill="#9ec4d5"/>
      <circle cx="130" cy="75" r="10" fill="#f1f7fa"/><circle cx="130" cy="75" r="4" fill="#9ec4d5"/>
    </g> : <g transform="translate(35 48)" stroke="#176787" strokeWidth="2" strokeLinejoin="round">
      <path d="M6 55 20 24Q24 12 41 11l92-1q19 0 30 13l23 27q7 8 0 14l-8 5H12Q2 69 6 55Z" fill="#f7fbfd"/>
      <path d="M20 30q5-13 21-13h89q16 0 26 13l9 11H15Z" fill="#c9e1ed"/>
      <path d="M33 22h18v14H26Zm24 0h20v14H57Zm26 0h20v14H83Zm26 0h20l12 14h-32Z" fill="#f2f8fb"/>
      <path d="m144 19 13 12 7 10h-16l-15-22ZM9 48h163M8 56h177M22 68h139" />
      <path d="m172 49 10 5h-12" fill="#c9e1ed"/><circle cx="42" cy="69" r="7" fill="#f1f7fa"/><circle cx="139" cy="69" r="7" fill="#f1f7fa"/>
    </g>}
    <path d="M12 129h236" stroke="#9dbbc9" strokeWidth="1.5" strokeDasharray="5 5"/>
  </svg>;
}
