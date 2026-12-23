export const clean=s=>s.toLowerCase().replace(/[’']/g,'').replace(/^(hey |okay |ok )?(jarvis|jervis|service)[, ]+/,'').trim().replace(/[?.!]+$/,'')
function yours(text){
 return text.replace(/\bI am\b/g,'you are').replace(/\bI[’']m\b/g,'you are').replace(/\bI\b/g,'you').replace(/\bmy\b/gi,'your').replace(/\bme\b/g,'you').replace(/(^|[.!?] )you/g,m=>m.replace('you','You'))
}
export function identity(text,p){
 const t=clean(text).replace(/^(?:please |can you |could you |do you know |tell me |remember )+/,'')
 if(/^(?:who am i|who i am|my name|what(?:s| is) my (?:full )?name|what do you know about me|introduce me|tell me about myself|who is manveer(?: singh)?(?: plaha)?)$/.test(t))
 return 'You’re '+p.name+'. I’m Jarvis, your engineering assistant. ' +yours(p.about||'')+'\n\n'+yours(p.ambition)
 if(/^(who are you|who is jarvis|what is your name|whats your name)$/.test(t))return 'I’m Jarvis, your personal engineering assistant. You’re '+p.name+'.'
 if(/^(what (are|is) my (dreams?|ambitions?|goals?)|what do i want to (do|become)|my ambitions?)$/.test(t))return yours(p.ambition)
 if(/^(my projects|what (have i built|are my projects)|list my projects)$/.test(t))return p.projects
}
const lesson=(title,rows,alternative,more={})=>({title,alternative,steps:rows.map(([ink,say])=>({ink,say})),source:'Built-in lesson',flow:[],...more})
const logLesson=()=>lesson('Integrating ln x',[
 ['I = ∫ ln x dx,    x > 0','For a real logarithm we need positive x. Think of the integrand as the natural log of x times one.'],
 ['u = ln x,    dv = dx','Use integration by parts. Differentiating the logarithm will give us a reciprocal that cancels the x we get from integrating one.'],
 ['du = (1/x) dx,    v = x','The derivative of natural log x is one over x. An antiderivative of one is x.'],
 ['I = x ln x − ∫ x(1/x) dx','Use u v minus the integral of v d u. The two factors inside this integral cancel.'],
 ['I = x ln x − x + C','The integral of one is x. Keep the minus sign and include an arbitrary constant.'],
 ['d/dx (x ln x − x) = ln x','Check by the product rule. We get log x plus one minus one, exactly the original integrand.']
 ],'Try substitution instead. Put t = ln x, so x = e^t and dx = e^t dt. Integrate t e^t by parts to get (t − 1)e^t + C, then substitute back.',{kind:'log',source:'Worked example · real x > 0'})
const product=()=>lesson('Reverse the product rule',[
 ['d/dx (x ln x) = ln x + 1','Start with the product of x and its natural logarithm. Differentiating gives the logarithm plus one.'],
 ['ln x = d/dx (x ln x) − 1','Move the extra one to the other side.'],
 ['∫ ln x dx = x ln x − x + C','Integrate both sides, for positive x. This recovers the same answer without starting with the integration by parts formula.']
 ],'Integration by parts gives the same identity because it comes from the product rule.',{kind:'log'})
const errorLog=()=>lesson('Check the missing term',[
 ['F(x) = x ln x + C','Test the proposed answer by differentiating it on the positive real axis.'],
 ["F'(x) = ln x + 1",'The product rule gives an extra one. That is the first mismatch.'],
 ['F(x) = x ln x − x + C','Subtract x so its derivative cancels the extra one. A constant alone cannot do this.']
 ],'Integrate by parts with u = ln x and dv = dx. The remaining integral is exactly x plus a constant.',{kind:'log'})
function gcd(a,b){return b?gcd(b,a%b):Math.abs(a)}
function power(text){
 const m=text.match(/^(?:please |can you |show me how to )?(?:integrate|(?:find )?(?:the )?integral of)\s+([+-]?\d{1,4})?\s*\*?\s*x(?:\s*(?:\^|to the power (?:of )?)\s*(-?\d{1,2})|\s*(squared|cubed|²|³))?(?:\s*dx)?$/)
 if(!m)return
 const a=Number(m[1]??1),n=m[2]!==undefined?Number(m[2]):({'squared':2,'²':2,'cubed':3,'³':3}[m[3]]||1)
 if(!a)return
 if(n===-1)return lesson('The reciprocal exception',[[a+' / x','The power rule for integration would divide by zero here.'],[a+' ln |x| + C','Use the logarithm of the absolute value on each interval excluding zero.']],'Different constants may apply on either side of zero.')
 const p=n+1,g=gcd(a,p),b=a/g*Math.sign(p),d=Math.abs(p)/g
 const result=(d===1?(b===1?'':b===-1?'−':b+' '):'('+b+'/'+d+') ')+'x'+(p===1?'':'^'+p)
 return lesson('Integrating a power',[
 ['∫ '+(a===1?'':a+' ')+'x^'+n+' dx','Add one to the exponent.'+(n<0?' Exclude zero.':'')],
 ['n + 1 = '+p,'Divide the original coefficient by the new exponent, '+p+'.'],
 [result+' + C','The arbitrary constant disappears on differentiation.']
 ],'Check by differentiating. The new exponent multiplies the coefficient and returns the original power.',{source:'Calculated · integer powers'})
}
export function lessonFor(text,p){
 let t=clean(text).replace(/,? say,? /g,' ').replace(/^(?:please |can you |could you |show me how to |tell me how to |show me |how (?:do|can) i |please explain )+/,'').replace(/(?:natural (?:logarithm|log)(?: of)?|l n|ellen|elan|allen|ln of) (?:x|ex|eggs)\b/g,'ln x').replace(/ln\s*\(x\)/g,'ln x').replace(/\blnx\b/g,'ln x')
 if(/^(integrate|integration of|integral of|find the integral of|the integral of|∫)\s*ln x(?:\s*d ?x)?(?: (?:by parts|using integration by parts|step by step|please))?$/.test(t))return logLesson()
 if(/^(?:check(?: my work)?[: ]+|i got |is )?(?:∫\s*ln x\s*d ?x\s*=\s*)?x\s*\*?\s*ln x\s*\+\s*c(?: correct| right)?$/.test(t)&&/check|i got|∫|correct|right/.test(t))return errorLog()
 if(/^(another method for ln x|reverse the product rule)$/.test(t))return product()
 if(/^(?:show |model |simulate |explain )?(?:a |the )?(?:projectile motion|projectile|trajectory)$/.test(t))return lesson('Projectile motion',[
 ['v_x = v cos θ,   v_y = v sin θ','Resolve the initial velocity into horizontal and vertical components. Assume level ground with no drag.'],
 ['x = v_x t','The horizontal velocity stays constant.'],
 ['y = v_y t − g t²/2','Gravity reduces vertical velocity. Use g equal to 9.81 metres per second squared.'],
 ['R = v² sin(2θ) / g','Set the height to zero and use the later time. Try two complementary angles in the model.']
 ],'Eliminate time to obtain y = x tan θ − g x² / (2 v² cos² θ). The result is a parabola.',{kind:'projectile'})
 if(/^(?:show |explain |model )?(?:a )?(?:series )?rlc(?: resonance| circuit)?$/.test(t))return lesson('Series RLC resonance',[
 ['X_L = 2π f L','Inductive reactance increases with frequency.'],
 ['X_C = 1 / (2π f C)','Capacitive reactance decreases with frequency.'],
 ['f_0 = 1 / (2π √(LC))','At resonance the two reactances cancel.'],
 ['I_max = V / R','In the ideal series circuit the maximum current is limited by resistance alone.']
 ],'Inspect power rather than current. Half power occurs when the absolute difference in reactances equals R.',{kind:'rlc'})
 if(/^(?:show |explain |map |show me )?(?:my )?plant doctor(?: architecture| pipeline)?$/.test(t)&&p.projects.includes('Plant Doctor'))return lesson('Plant Doctor',[
 ['Leaf image → ESP32-S3','Your rover captures a leaf. Check framing, focus and illumination before judging the classifier.'],
 ['Pixels → model → prediction','Use the same crop and pixel normalization as training. Time preprocessing separately from inference.'],
 ['Latency = t_end − t_start','Measure several runs and compare the median and worst case. Never treat one prediction as a diagnosis.']
 ],'Compare the same fixed test image on desktop and on the rover. This helps separate camera effects from conversion or inference errors.',{flow:['Camera','Preprocess','On-device model','Prediction'],source:'Project walkthrough'})
 return power(t)
}
export function followup(t,plan,index){
 if(!plan)return
 t=clean(t)
 if(plan.kind==='log'&&/^(?:why (?:did you (?:choose|use) |use )?(?:integration by parts|by parts)|why that method|why (?:did you )?choose (?:u|ln x)(?: as u)?)$/.test(t))return 'Because differentiating ln x gives 1 over x, while integrating 1 gives x. Their product is 1. Reversing those choices would require knowing the integral we are looking for.'
 if(plan.kind==='log'&&/^(?:show (?:me )?|try )?(?:another (?:way|method|solution)|a different method|alternative method)$/.test(t))return plan.title.startsWith('Reverse')?logLesson():product()
 if(plan.title==='Integrating ln x'&&/^(why|why this step|explain this step)$/.test(t))return ['The real exponential is always positive, so its inverse, ln, is defined only for positive inputs.','Pick the logarithm for u because it becomes simpler when differentiated. The other choice would ask us to integrate ln x before we even start.','Implicitly differentiate exp(u) = x. This gives exp(u) times du/dx = 1, hence du/dx = 1/x.','Integrate the product rule d(uv) = u dv + v du and move the v du term to the other side.','A constant can be added because any two primitives on this interval differ by a constant.','The product rule adds x times 1/x, so leaving out minus x would give a derivative that is too large by one.'][index]
 if(/^(why|why this step|explain (?:this|that)(?: step)?|what happened here)$/.test(t))return plan.steps[index].say+' '+(plan.alternative||'')
 if(/^(?:show (?:me )?)?(?:another way|alternative|another method|another solution)$/.test(t))return plan.alternative
}
