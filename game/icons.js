// The signs used in menus and lists: stencils sprayed in worn paint, drawn here so that they look the same on every device.
// F is the paint, D the dark cut-outs, L a thin painted line.
const F='fill="#d9b36a"',D='fill="#1d1814"',L='fill="none" stroke="#d9b36a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"',K='fill="none" stroke="#1d1814" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
const SHAPES                      ={
 treasury:`<ellipse cx="7" cy="15.6" rx="5.2" ry="2" ${F}/><path d="M1.8 11.4v2.2c0 1.1 2.3 2 5.2 2s5.2-.9 5.2-2v-2.2c0 1.1-2.3 2-5.2 2s-5.2-.9-5.2-2z" ${F}/><ellipse cx="7" cy="9.6" rx="5.2" ry="2" ${F}/><circle cx="14.2" cy="6.6" r="4.4" ${F}/><path d="M14.2 4v5.2M12.6 5.2h2.4M13 8h2.4" ${K}/>`,
 government:`<path d="M10 1.6 18.4 6v1.8H1.6V6z" ${F}/><path d="M3.4 9h2.4v5.6H3.4zM8.8 9h2.4v5.6H8.8zM14.2 9h2.4v5.6h-2.4zM1.6 15.8h16.8v2.4H1.6z" ${F}/><circle cx="10" cy="5.2" r="1" ${D}/>`,
 council:`<circle cx="10" cy="5.6" r="3.6" ${F}/><path d="M3 18.2c0-5 2.8-7.8 7-7.8s7 2.8 7 7.8z" ${F}/><path d="m10 11.4 1.3 1.6-.7 4.2h-1.2L8.7 13z" ${D}/>`,
 war:`<path d="M1.4 7.2h12.2V5.8h1.4v1.4h3.6v2h-5.8l-.6 1.2h-2l.5 4.2H8.2l-.8-4.2H5.6l-1.4 3H1.4z" ${F}/><path d="M6.2 5h4v1.4h-4z" ${F}/>`,
 diplomacy:`<path d="M1 6.4 4.6 5l5 1.6L15.4 5 19 6.4v6l-2.4.6-4.4 3.8c-1.4 1.2-3 1.2-4.4 0L3.4 13 1 12.4z" ${F}/><path d="m9.6 6.8-2.8 2.8c1 1.3 2.4 1.2 3.6 0l5 4M8.4 13.2l2 1.8M10.6 11.6l2 1.8" ${K}/>`,
 trade:`<path d="M10 1.8 18 5.4v9L10 18.2 2 14.4v-9z" ${F}/><path d="M2.6 5.8 10 9.2l7.4-3.4M10 9.2v8.4M6 3.8l7.6 3.6v3" ${K}/>`,
 faith:`<path d="M7 9h6v8H7z" ${F}/><path d="M4 16.6h12v1.9H4z" ${F}/><path d="M10 1.2c2 2.2 2.6 3.2 2.6 4.3a2.6 2.6 0 0 1-5.2 0c0-1.1.6-2.1 2.6-4.3z" ${F}/><path d="M9 9v2.6M11.4 9v1.5" ${K}/>`,
 factions:`<path d="M2 7.6h4L14.6 3v13L6 11.8H2z" ${F}/><path d="M4.4 12.6h3l1 5H5.6z" ${F}/><path d="M16.8 6.4c1.5 1.8 1.5 4.6 0 6.4" ${L}/><path d="M6.2 7.8v3.8" ${K}/>`,
 family:`<circle cx="6" cy="5" r="2.7" ${F}/><circle cx="14" cy="5" r="2.7" ${F}/><path d="M1.4 17c0-5 1.8-8 4.6-8 1.5 0 2.7.8 3.5 2.2h1C11.3 9.8 12.5 9 14 9c2.8 0 4.6 3 4.6 8z" ${F}/><circle cx="10" cy="11.8" r="2.3" ${F} stroke="#1d1814" stroke-width="1.2"/><path d="M6.4 18.6c0-2.7 1.5-4.4 3.6-4.4s3.6 1.7 3.6 4.4z" ${F} stroke="#1d1814" stroke-width="1.2"/>`,
 people:`<circle cx="4.4" cy="7.2" r="2.2" ${F}/><circle cx="15.6" cy="7.2" r="2.2" ${F}/><path d="M.8 16.4c0-3.9 1.3-6 3.6-6s3.6 2.1 3.6 6zM12 16.4c0-3.9 1.3-6 3.6-6s3.6 2.1 3.6 6z" ${F}/><circle cx="10" cy="5.4" r="2.9" ${F} stroke="#1d1814" stroke-width="1.1"/><path d="M5.2 18.4c0-5.4 1.8-8.8 4.8-8.8s4.8 3.4 4.8 8.8z" ${F} stroke="#1d1814" stroke-width="1.1"/>`,
 decisions:`<path d="M2 2.6h16v11.2h-7.6L6 18v-4.2H2z" ${F}/><path d="M7.7 6.6c.2-2.2 4.6-2.2 4.6.2 0 1.5-2.2 1.5-2.2 2.9M10.1 11.6v.1" ${K} style="stroke-width:1.7"/>`,
 goals:`<path d="M4 1.6h2v17H4z" ${F}/><path d="M6.8 2.4c3.2-1.4 5.6 1.6 10.6.2l-2 4 2 4.2c-5 1.4-7.4-1.6-10.6-.2z" ${F}/>`,
 tongue:`<path d="M1.4 2.8h11v7.4H7L4 13v-2.8H1.4z" ${F}/><path d="M13.6 7h5v7.2H17V17l-3-2.8H8v-2.6l5.6-.2z" ${F}/><path d="M4 5.4h5.6M4 7.7h3.6" ${K}/>`,
 customs:`<path d="M3 3c4.6 1.6 9.4 1.6 14 0 .8 7.6-1.4 13-7 15.4C4.4 16 2.2 10.6 3 3z" ${F}/><path d="M5.6 8.4c1-1 2.4-1 3.2.2M11.2 8.6c.8-1.2 2.2-1.2 3.2-.2M7 12.8c2 1.6 4 1.6 6 0" ${K}/>`,
 descent:`<path d="M10 3.4v6.4M4.6 14V9.8h10.8V14" ${L}/><circle cx="10" cy="3.8" r="2.6" ${F}/><circle cx="4.6" cy="15.4" r="2.6" ${F}/><circle cx="15.4" cy="15.4" r="2.6" ${F}/><circle cx="10" cy="15.4" r="2" ${F}/>`,
 safety:`<path d="M10 1.6c2.4 1.6 4.8 2.2 7.4 2.2 0 7-2 12-7.4 14.8C4.6 15.8 2.6 10.8 2.6 3.8c2.6 0 5-.6 7.4-2.2z" ${F}/><path d="m5.4 7.2 4.6 3.2 4.6-3.2M6 11l4 2.8 4-2.8" ${K}/>`,
 world:`<circle cx="10" cy="10" r="8.3" ${F}/><path d="M1.9 10h16.2M10 1.9c-5 4.6-5 11.6 0 16.2M10 1.9c5 4.6 5 11.6 0 16.2M3.4 5.6c4 1.8 9.2 1.8 13.2 0M3.4 14.4c4-1.8 9.2-1.8 13.2 0" ${K} style="stroke-width:1"/>`,
 ship:`<path d="M1.2 11.6h17.6l-2.8 5.8H4z" ${F}/><path d="M4 7.4h4v3H4zM8.8 7.4h4v3h-4zM8.8 3.6h4v3h-4zM14 5h2.6v5.4H14z" ${F}/>`,
 books:`<path d="M10 4.6C7.6 3 4.6 2.8 1.6 3.4v12.2c3-.6 6-.4 8.4 1.2 2.4-1.6 5.4-1.8 8.4-1.2V3.4c-3-.6-6-.4-8.4 1.2z" ${F}/><path d="M10 5v11.2M4 7c1.4-.2 2.7 0 4 .5M4 10c1.4-.2 2.7 0 4 .5M12 7.5c1.3-.5 2.6-.7 4-.5M12 10.5c1.3-.5 2.6-.7 4-.5" ${K} style="stroke-width:1"/>`,
 island:`<path d="M1 17.6c1.8-4.4 5-6 9-6s7.2 1.6 9 6z" ${F}/><path d="M9.6 12c.4-3 1-5 2.2-7" ${L}/><path d="M12 5.2C9.8 3 7.4 3 5.4 5c2.4-.4 4.4-.2 6.6.2zM12 5.2c.6-2.6 2.6-3.8 5.2-3-2 .6-3.6 1.6-5.2 3zM12 5.2c2.6-.8 4.8.2 5.6 2.8-1.6-1.6-3.4-2.4-5.6-2.8z" ${F}/>`,
 radio:`<path d="M1.8 6.4h16.4v11H1.8z" ${F}/><path d="m4.6 6 9.6-4.4" ${L}/><circle cx="6.6" cy="11.9" r="2.9" ${D}/><path d="M12 9.6h4M12 12h4M12 14.4h4" ${K}/>`};
export const pic=(k       )=>`<svg class="pic" viewBox="0 0 20 20" aria-hidden="true">${SHAPES[k]||''}</svg>`;
export const PICS=Object.keys(SHAPES);
