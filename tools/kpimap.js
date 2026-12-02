// KPI number -> function (category). Ranges are inclusive, single numbers are also allowed.
const R=[
['Business Performance',[[206,215]]],
['Accounts & Finance',[[216,227],[394,396]]],
['Admin & HR Operations',[[228,246],[398,398]]],
['Loyalty & CRM',[[247,257]]],
['Sales & Customer',[[258,259],[303,306],[326,326]]],
['Marketing & Events',[[260,277]]],
['IT Support',[[278,283]]],
['New Store & Expansion',[[284,296],[301,302]]],
['Legal & Compliance',[[297,300]]],
['Security & Gate',[[307,309],[372,374]]],
['Handover Counter',[[310,313]]],
['Cash Counter',[[314,315],[329,329]]],
['Store Operations',[[316,317],[324,325],[327,328],[330,330]]],
['Slip Counter',[[318,323]]],
['GRN, Inventory & Purchase',[[331,333],[335,341],[380,386]]],
['Quality Check',[[342,348]]],
['Audit',[[349,351]]],
['Dispatch & Logistics',[[352,354],[375,379]]],
['Warehouse',[[334,334],[355,358],[364,365],[370,371]]],
['Transport & Delivery',[[359,363],[366,369]]],
['Time, Report & Compliance',[[397,397]]],
];
const map={};for(const [c,rs] of R)for(const [a,b] of rs)for(let i=a;i<=b;i++){if(map['KPI-'+i])throw new Error('dup '+i);map['KPI-'+i]=c}
module.exports={map,R};
