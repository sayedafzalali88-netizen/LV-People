-- Running Sites: the field officer (not HR) saves the duty marks of his own sites (CLDUTY)
-- and the "submitted" mark of their month (CLMON). Bills (CLBILL) and payments (CLPAY) stay HR only.
-- Same list as before, with CLDUTY and CLMON added at the end.
create or replace function app_private.emp_store(p text)
 returns boolean
 language sql
 immutable
 set search_path to ''
as $function$
  select p = any(array['LEAVES','ENC','XIT','XPAY','AR','REGS','RH','ADV','MRATE','AUD','CT','KYC','SURV','TASKS','WFI','DEC','MTG','CHAL','RFL','BIL','CLF','EL','SVL','EVP','CCO','STKA','SUPT','AIS','AREQ',
    'FBT','CFB','ASG','TODO','DAILYT','SLP','SLASG','SLLOG','SLT','SLCERT','CREQ','XADV','XREP','XRES','XTRIP','UREQ','WISH','CHE','POLL','RECOG',
    'SRC.content','SRC.campaign','SRC.post','SRC.creview','SRC.ttest','SRC.audience','AUDIT','TDSD','IBL','GVP','JDACK','SRQ','DSCORE','SHOLD','CSACK','SLEAD','CLMAP',
    'CLDUTY','CLMON']) $function$;
