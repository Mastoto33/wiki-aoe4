# lignes à modèle : montées en gamme et formation accélérée
G={'AXEMAN':'Hommes à la hache','SPEARMAN':'Lanciers','SLINGERS':'Frondeurs','CHARIOTS':'Archers sur char','CAMEL_RIDERS':'Chameliers','ELEPHANTS':'Éléphants de guerre','GUARDHOUSE_SOLDIERS':'soldats du Corps de garde','STABLE_SOLDIERS':"soldats de l'Écurie",'DOJO_SOLDIERS':'soldats du Dojo','WAR_HUT_SOLDIERS':'soldats de la Hutte de guerre','NOBLES_HUT_SOLDIERS':'soldats de la Hutte des nobles','GREAT_TEMPLE_SOLDIERS':'soldats du Grand Temple','INFANTRY':'infanterie','ARCHERS':'soldats à distance','CAVALRY':'cavalerie','RANGED_SOLDIERS':'soldats à distance','BARRACKS_SOLDIERS':'soldats de la Caserne','MIGDOL_SOLDIERS':'soldats du Bastion Migdol','LONGHOUSE_SOLDIERS':'soldats de la Maison longue','GREAT_HALL_SOLDIERS':'soldats de la Grande halle','HILL_FORT_SOLDIERS':'soldats du Fort de colline','MAINLINE_SOLDIERS':'soldats de la Caserne militaire','COUNTER_SOLDIERS':'soldats de la Caserne de contre','PALACE_SOLDIERS':'soldats du Palais'}
P={'MEDIUM':'Niveau moyen','HEAVY':'Niveau lourd','CHAMPION':'Niveau champion','ELITE':'Niveau élite','LEVY':'Levée','CONSCRIPT':'Conscription'}
def gen(n):
    p,_,g=n.partition('_')
    if p in P and g in G:
        t='Formation plus rapide.' if p in('LEVY','CONSCRIPT') else ('Plus de PV et d’attaque'+(', et plus de portée' if g=='SLINGERS' else '')+'.'+(' S’obtient seulement par le Bushido.' if p=='ELITE' else ''))
        return f"{P[p]} : {G[g]}",t
S={'$ATT':"Plus d'attaque pour soldats humains, héros, navires et bâtiments.",'$ARM':"Soldats humains, héros et navires résistent mieux aux dégâts tranchants (et les navires à l'écrasement).",'$BOU':'Soldats humains, héros et navires résistent mieux aux dégâts perforants.',
'$CV':"Fais-la commercer entre ton Marché et un Forum pour gagner de l'or : plus le trajet est long, plus elle rapporte.",'$C1':'Navire de corps-à-corps. Bon contre les navires de siège.','$C2':'Navire de siège. Bon contre les navires à flèches et les bâtiments.','$A':'Navire à flèches. Bon contre les navires de corps-à-corps. Peut transporter des unités.','$H':'Bon contre les soldats humains.','$B':'Bon contre les soldats humains et les bâtiments.','$F':"Vole : seules les unités à distance peuvent l'attaquer.",'$M':'Bon contre les unités mythiques.','$R':'Passe à distance contre les unités volantes. Ramasse les reliques.'}
def exp(s):
    for k in sorted(S,key=len,reverse=True): s=s.replace(k,S[k])
    return s
