import tower from './tower-site.json'
import site from './east-site.json'
// Retain local dimensions. The inventory owns these trees year round.
export const eastDimensions=new Map([...site.trees,...tower.trees].map(r=>[r[0],r]))
