// Small, offline TeX subset for cards. Generate only fixed MathML elements,
// never accept raw markup, links, macros or style instructions from a card.
import {esc} from './ui.js';
const symbols = new Map(Object.entries({
  alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ϵ',varepsilon:'ε',zeta:'ζ',eta:'η',
  theta:'θ',vartheta:'ϑ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',pi:'π',
  rho:'ρ',sigma:'σ',tau:'τ',upsilon:'υ',phi:'ϕ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',
  Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Psi:'Ψ',Omega:'Ω',
  cdot:'·',times:'×',div:'÷',pm:'±',mp:'∓',approx:'≈',sim:'∼',simeq:'≃',equiv:'≡',propto:'∝',
  leq:'≤',geq:'≥',le:'≤',ge:'≥',ne:'≠',neq:'≠',in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',
  cup:'∪',cap:'∩',forall:'∀',exists:'∃',emptyset:'∅',infty:'∞',partial:'∂',nabla:'∇',int:'∫',
  iint:'∬',oint:'∮',sum:'∑',prod:'∏',ell:'ℓ',hbar:'ℏ',to:'→',rightarrow:'→',Rightarrow:'⇒',
  Leftrightarrow:'⇔',mapsto:'↦',ldots:'…',cdots:'⋯',langle:'⟨',rangle:'⟩',vert:'|',Vert:'‖',
  Re:'ℜ',Im:'ℑ',circ:'∘',perp:'⊥',parallel:'∥',deg:'°',approximate:'≈'
}));
const accents=new Map(Object.entries({dot:'˙',ddot:'¨',vec:'→',hat:'^',bar:'¯',tilde:'~',overline:'¯'}));
const functions=new Set('sin cos tan cot arcsin arccos arctan sinh cosh tanh exp log ln lim max min arg det sup inf dim'.split(' '));

function mathML(tex) {
  const tokens=tex.match(/\\[a-zA-Z]+|\\.|[\d]+(?:\.\d+)?|[^\s]/gu) || [];
  let i=0;
  function invalid() {throw new Error('unsupported');}
  function atom(depth){
    if(depth>44 || i>=tokens.length) invalid();
    let token=tokens[i++];
    if(token==='{'){
      const body=row(depth+1);
      if(tokens[i++]!=='}') invalid();
      return '<mrow>'+body+'</mrow>';
    }
    if(token==='}'||token==='^'||token==='_') invalid();
    if(token.startsWith('\\')){
      const cmd=token.slice(1);
      if(['frac','dfrac','tfrac'].includes(cmd)) return '<mfrac>'+atom(depth+1)+atom(depth+1)+'</mfrac>';
      if(cmd==='sqrt'){
        if(tokens[i]==='['){
          i++; const exponent=row(depth+1,']');
          if(tokens[i++]!==']') invalid();
          return '<mroot>'+atom(depth+1)+'<mrow>'+exponent+'</mrow></mroot>';
        }
        return '<msqrt>'+atom(depth+1)+'</msqrt>';
      }
      if(cmd==='left'||cmd==='right') return atom(depth+1);
      if(functions.has(cmd)) return '<mi mathvariant="normal">'+cmd+'</mi>';
      if(accents.has(cmd)) return '<mover accent="true">'+atom(depth+1)+'<mo>'+accents.get(cmd)+'</mo></mover>';
      if([',',';',':',' ','quad','qquad','!'].includes(cmd)) return '<mspace width="'+(cmd==='!'?'0':cmd==='quad'?'1':cmd==='qquad'?'2':'.2')+'em"/>';
      if(['mathrm','operatorname','mathbb'].includes(cmd)){
        if(tokens[i++]!=='{') invalid();
        let value='';
        while(i<tokens.length && tokens[i]!=='}') value+=tokens[i++];
        if(tokens[i++]!=='}'||!/^[a-zA-Z0-9]+$/.test(value)) invalid();
        if(cmd==='mathbb'){
          value=({R:'ℝ',N:'ℕ',Z:'ℤ',C:'ℂ',Q:'ℚ',P:'ℙ'})[value];
          if(!value) invalid();
        }
        return '<mi mathvariant="normal">'+esc(value)+'</mi>';
      }
      if(['{','}','%','|'].includes(cmd)) token=cmd==='|'?'‖':cmd;
      else if(symbols.has(cmd)) token=symbols.get(cmd);
      else invalid();
    }
    if(/^\d/.test(token)) return '<mn>'+token+'</mn>';
    const tag=/^\p{L}$/u.test(token)?'mi':'mo';
    return '<'+tag+'>'+esc(token==='-'?'−':token)+'</'+tag+'>';
  }
  function row(depth, end='}') {
    if(depth>44) invalid();
    let result='';
    while(i<tokens.length && tokens[i]!==end) {
      const base=atom(depth);
      let low='',high='';
      while(tokens[i]==='_' || tokens[i]==='^') {
        const pos=tokens[i++];
        if(pos==='_'){ if(low) invalid();low=atom(depth+1); }
        else { if(high) invalid(); high=atom(depth+1); }
      }
      const tag=low && high?'msubsup':low?'msub':high?'msup':'';
      result+=tag?'<'+tag+'>'+base+low+high+'</'+tag+'>':base;
    }
    return result;
  }
  const result=row(0);
  if(i!==tokens.length || !result) invalid();
  return result;
}

export function richText(input) {
  const pattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;
  let out='',cursor=0;
  for (const match of input.matchAll(pattern)){
    out+=esc(input.slice(cursor,match.index));
    const formula=match[1]||match[2]||match[3]||match[4];
    const display=match[1]||match[2];
    try {
      const markup=mathML(formula);
      out+=`<span class="equation${display?' block':''}"><math xmlns="http://www.w3.org/1998/Math/MathML" display="${display?'block':'inline'}"><mrow>${markup}</mrow></math></span>`;
    } catch {out+=esc(match[0]);}
    cursor=match.index+match[0].length;
  }
  return out+esc(input.slice(cursor));
}
