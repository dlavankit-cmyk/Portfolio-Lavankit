// Closed contours share one fill. The four left legs bend outward at different heights.
export const abdomen = 'M46 34 Q40 28 44 22 Q49 15 55 22 Q60 28 54 34 Q62 39 58 47 Q64 58 58 74 Q55 84 50 91 Q42 81 39 66 Q36 55 42 47 Q38 39 46 34 Z';
export const legs = [
 'M46 38 Q37 32 30 28 Q23 23 34 8 Q20 16 19 26 Q19 33 42 43 Z',
 'M43 42 Q28 36 16 33 Q7 30 14 14 Q3 26 4 35 Q7 41 39 47 Z',
 'M43 48 Q27 47 12 53 Q5 58 9 68 Q13 81 18 89 Q13 65 18 60 Q28 55 43 54 Z',
 'M42 55 Q31 58 24 67 Q21 72 24 83 L29 108 Q31 100 30 82 Q28 74 32 70 L46 61 Z'
];
export function badge(id:string){
  const left=legs.join(' ');
  return '<g id="'+id+'" fill="#080808"><path d="'+abdomen+' '+left+'"/><path transform="translate(100 0) scale(-1 1)" d="'+left+'"/></g>';
}
