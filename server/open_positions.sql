-- Open Positions: employees may save their own "I'm interested" applications (store OPINT).
-- Same list as before, with 'OPINT' added at the end. Run once in Supabase > SQL Editor. Safe to run again.
create or replace function app_private.emp_store(p text) returns boolean language sql immutable set search_path = '' as $$
  select p = any(array['LEAVES','ENC','XIT','XPAY','AR','REGS','RH','ADV','MRATE','AUD','CT','KYC','SURV','TASKS','WFI','DEC','MTG','CHAL','RFL','BIL','CLF','EL','SVL','EVP','CCO','STKA','SUPT','AIS','AREQ',
    'FBT','CFB','ASG','TODO','DAILYT','SLP','SLASG','SLLOG','SLT','SLCERT','CREQ','XADV','XREP','XRES','XTRIP','UREQ','WISH','CHE','POLL','RECOG',
    'SRC.content','SRC.campaign','SRC.post','SRC.creview','SRC.ttest','SRC.audience','AUDIT','TDSD','IBL','GVP','JDACK','SRQ','DSCORE','SHOLD','CSACK','SLEAD','CLMAP',
    'CLDUTY','CLMON','OPINT']) $$;
