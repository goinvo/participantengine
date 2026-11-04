export const participants = [
 {id:'maya',name:'Maya',context:'A familiar routine',routine:'Eight weekly check-ins completed',preference:'One short question at a time',note:'Usually participates on weekend mornings.'},
 {id:'leon',name:'Leon',context:'Changing shifts',routine:'Tasks happen at different times each week',preference:'Choose a convenient time',note:'A fixed morning reminder may arrive during work.'},
 {id:'ana',name:'Ana',context:'Making room for care',routine:'Completes tasks between caregiving commitments',preference:'Keep the next step small',note:'Available time changes from day to day.'},
 {id:'sam',name:'Sam',context:'New to the study',routine:'First week; no established pattern yet',preference:'Show one concrete next step',note:'Silence is not evidence of lost motivation.'},
 {id:'riley',name:'Riley',context:'Comfortable with devices',routine:'Checks device status before asking for help',preference:'Explain the problem directly',note:'Technical confidence does not explain every missed task.'},
 {id:'jo',name:'Jo',context:'A quieter week',routine:'Recently asked for fewer interruptions',preference:'Respect a request to pause',note:'A pause should not trigger more reminders.'},
];
export const events = [
 {id:'missed',name:'One reading is late',facts:['Expected reading has not arrived.','No reason has been reported.'],reason:'unknown',confidence:'low'},
 {id:'sync',name:'Cuff cannot sync',facts:['Three connection attempts failed.','The cause has not been confirmed.'],reason:'device',confidence:'some'},
 {id:'battery',name:'Device battery is low',facts:['Device reports a low battery.','A reading has not arrived.'],reason:'battery',confidence:'high'},
 {id:'late',name:'Several tasks are slipping',facts:['Two tasks are late.','Device reports normal operation.','The participant has not explained why.'],reason:'burden',confidence:'some'},
 {id:'pause',name:'Participant requests a pause',facts:['The participant explicitly requested a pause.'],reason:'pause',confidence:'high'},
 {id:'forgot',name:'Participant says “I forgot”',facts:['The participant says they missed the task.'],reason:'forgot',confidence:'high'},
 {id:'routine',name:'Usual timing no longer works',facts:['The participant says their routine changed.'],reason:'routine',confidence:'high'},
 {id:'offline',name:'Phone is offline',facts:['The app reports no network connection.','Reading is waiting on the phone.'],reason:'offline',confidence:'high'},
 {id:'recovered',name:'Reading has arrived',facts:['The expected reading is now available.'],reason:'resolved',confidence:'high'},
 {id:'steady',name:'Nothing needs attention',facts:['No task is overdue.','No help request is open.'],reason:'steady',confidence:'high'},
];
export const answers = [
 {id:'forgot',label:'Just missed it'}, {id:'device',label:'Equipment problem'},
 {id:'routine',label:'My routine changed'}, {id:'help',label:'I need help'},
 {id:'pause',label:'Taking a break'}, {id:'other',label:'Something else'},
];
export const experiences = {
 ask:{title:'Everything OK with your reading?',body:'One short answer will help us offer the right kind of support.',action:'Choose what fits',kind:'question'},
 device:{title:'Let’s check the connection.',body:'Bring the cuff and this phone closer together, then try connecting again. If that does not help, ask the study team.',action:'Try connecting',kind:'connection'},
 battery:{title:'Your cuff reports a low battery.',body:'Check its batteries before trying another reading. Your study team can help if you need support.',action:'I’ve checked the batteries',kind:'support'},
 burden:{title:'Would a different time help?',body:'You can tell the study team what would make this week more manageable. Choose a time to discuss, or ask for help.',action:'Choose a better time',kind:'offer'},
 pause:{title:'We’ll give you some space.',body:'You asked for a pause. The study team can help you decide when or whether to return.',action:null,kind:'wait'},
 forgot:{title:'Let’s find a time that works.',body:'Thanks for letting us know. Would you like to choose when to come back to your reading?',action:'Choose a time',kind:'offer'},
 routine:{title:'Your routine has changed.',body:'Tell the study team when a reminder would be useful. They can discuss a change that fits the study and your day.',action:'Choose a time to discuss',kind:'offer'},
 offline:{title:'Your reading is waiting for a connection.',body:'Reconnect this phone when you can. You do not need to repeat a reading just because the upload is pending.',action:'Check the connection',kind:'support'},
 resolved:{title:'Your reading has arrived.',body:'Thank you. There is nothing else to do right now.',action:null,kind:'wait'},
 help:{title:'Let’s get you some help.',body:'The study team can help with the equipment or talk through what is getting in the way.',action:'Request study-team help',kind:'support'},
 steady:{title:'You’re up to date.',body:'There is nothing to do right now. We’ll keep the next step small when something changes.',action:null,kind:'wait'},
 wait:{title:'We’ll wait for a better moment.',body:'There has not been a response. Another immediate reminder may add burden; the next check belongs in the study’s support plan.',action:null,kind:'wait'},
};
