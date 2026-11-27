-- Sales counselling: the store CSACK keeps "I have read it" (employee), "help given" (helper) and "talked" (HR).
-- It must be writable by people who are not HR, like the other employee stores. Safe to run again. No data is changed.
create or replace function app_private.emp_store(p text) returns boolean language sql immutable set search_path to '' as $function$
  select p = any(array['LEAVES','AR','REGS','RH','ADV','MRATE','AUD','CT','KYC','SURV','TASKS','WFI','DEC','MTG','CHAL','RFL','BIL','CLF','EL','SVL','EVP','CCO','STKA','SUPT','AIS','AREQ',
    'FBT','CFB','ASG','TODO','DAILYT','SLP','SLASG','SLLOG','SLT','SLCERT','CREQ','XADV','XREP','XRES','XTRIP','UREQ','WISH','CHE','POLL','RECOG',
    'SRC.content','SRC.campaign','SRC.post','SRC.creview','SRC.ttest','SRC.audience','AUDIT','TDSD','IBL','GVP','JDACK','SRQ','DSCORE','SHOLD','CSACK']) $function$;
