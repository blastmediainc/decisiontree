// Paste into Extensions > Apps Script in the Google Sheet.
const SHEET_NAME = 'Decision Submissions';
const TIME_ZONE = 'America/Vancouver';
// Use setup() once from the Apps Script editor before deploying.
const HEADERS = ['Submission ID','Submitted at (Pacific)','Week beginning (Monday)','Job name','Manager','Capacity / lead time','Margin impact','Workload inconvenience','Finished quality','Installation skillset','Production capability','Insource votes','Outsource votes','Final decision','Additional notes'];
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open Apps Script from your destination spreadsheet.');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID',ss.getId());
  ss.setSpreadsheetTimeZone(TIME_ZONE);
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1,1,1,HEADERS.length).setBackground('#214e3a').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1,HEADERS.length,145);
    sheet.setColumnWidth(1,260);
    sheet.setColumnWidth(2,190);
    sheet.setColumnWidth(4,250);
    sheet.setColumnWidth(15,450);
  }
}
function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {return json_({ok:true,message:'Blast Media decision submission endpoint is running.'});}
function decision_(answers) {
  if (answers.length !== 6) return null;
  return answers.filter(a=>a==='Yes').length > 3 ? 'Insource' : 'Outsource';
}
function clean_(value,max,required) {
  if(typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error('Invalid form values.');
  return value.trim();
}
// Prevent user-provided text from being interpreted as a spreadsheet formula.
function safe_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }
function monday_(date) {
  const day = Utilities.formatDate(date,TIME_ZONE,'yyyy-MM-dd');
  const d = new Date(day+'T00:00:00Z');
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return Utilities.formatDate(d,'UTC','yyyy-MM-dd');
}
function doPost(e) {
  let lock;
  try {
    if (!e || !e.postData || e.postData.contents.length > 12000) return json_({ok:false,error:'Invalid request.'});
    const p=JSON.parse(e.postData.contents);
    const id=clean_(p.id,80,true),job=clean_(p.job,160,true),manager=clean_(p.manager,120,true),notes=clean_(p.notes,3000,false);
    if(!/^[a-f0-9-]{20,80}$/i.test(id))return json_({ok:false,error:'Invalid submission ID.'});
    if(!Array.isArray(p.answers)||p.answers.length>6||p.answers.some(a=>a!=='Yes'&&a!=='No'))return json_({ok:false,error:'Invalid answers.'});
    const final=decision_(p.answers);
    if(!final)return json_({ok:false,error:'The decision tree is incomplete.'});
    const ssId=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
    if(!ssId)return json_({ok:false,error:'Run setup() in Apps Script first.'});
    lock=LockService.getScriptLock();
    lock.waitLock(20000);
    const sheet=SpreadsheetApp.openById(ssId).getSheetByName(SHEET_NAME);
    if(!sheet)return json_({ok:false,error:'Decision Submissions sheet is missing.'});
    const rows=sheet.getLastRow();
    const match=rows>1?sheet.getRange(2,1,rows-1,1).createTextFinder(id).matchEntireCell(true).findNext():null;
    const fmt=d=>Utilities.formatDate(new Date(d),TIME_ZONE,'MMM d, yyyy h:mm a')+' Pacific time';
    if(match)return json_({ok:true,id,submittedAt:fmt(sheet.getRange(match.getRow(),2).getValue())});
    const now=new Date();
    const votes=p.answers.filter(a=>a==='Yes').length;
    const answers=Array.from({length:6},(_,i)=>p.answers[i]||'');
    sheet.appendRow([id,now,monday_(now),safe_(job),safe_(manager),...answers,votes,p.answers.length-votes,final,safe_(notes)]);
    sheet.getRange(sheet.getLastRow(),2).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    SpreadsheetApp.flush();
    return json_({ok:true,id,submittedAt:fmt(now)});
  }catch(err){console.error(err);return json_({ok:false,error:'Could not save this decision. Please retry or contact the administrator.'});}
  finally{if(lock&&lock.hasLock())lock.releaseLock();}
}
