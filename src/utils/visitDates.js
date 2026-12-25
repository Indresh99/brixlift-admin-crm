const iso = date => date.toISOString().slice(0,10);
export const offset = (day,n) => iso(new Date(Date.parse(day+"T00:00Z")+n*86400000));
export const today = (now=Date.now()) => iso(new Date(now+330*60000));
export const monday = day => offset(day,-((new Date(day).getUTCDay()+6)%7));
