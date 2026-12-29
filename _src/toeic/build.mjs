// 原創 TOEIC 題庫。每題：[題目, 正確答案, 錯1, 錯2, 錯3, 解析]；執行 node _src/toeic/build.mjs 產生 toeic-data.js
import { writeFileSync } from 'node:fs';
import { part6, part7 } from './passages.mjs';
const part5 = [
["The marketing team must submit its budget proposal ____ Friday at noon.","by","until","since","during","by＋時間點表示「最晚在……之前」完成；until 表示動作持續到某時。"],
["Ms. Alvarez was praised for her ____ handling of the customer complaint.","professional","professionally","profession","professionalize","修飾名詞 handling 要用形容詞 professional。"],
["All visitors are required to sign in at the front desk before ____ the laboratory.","entering","enter","entered","entrance","before 在此為介系詞，後接動名詞 entering。"],
["The new printers are more reliable than the ones we ____ last year.","purchased","purchase","have purchased","purchasing","last year 是明確的過去時間，用過去簡單式。"],
["____ the heavy rain, the outdoor product launch went ahead as planned.","Despite","Although","Because","However","空格後是名詞片語 the heavy rain，用介系詞 Despite；Although 後面要接子句。"],
["Employees who wish to work remotely must obtain ____ from their supervisors.","approval","approve","approved","approvingly","obtain 為及物動詞，後接名詞 approval（核准）。"],
["The shipment ____ by the time the warehouse opens tomorrow morning.","will have arrived","arrived","has arrived","arriving","by the time＋現在式表未來，主要子句用未來完成式。"],
["Mr. Okafor will lead the training session ____ because his co-presenter is ill.","himself","him","his","he","主詞已是 Mr. Okafor，用反身代名詞 himself 強調「親自」。"],
["Please keep your receipt in case you need to ____ the item.","return","arrive","borrow","apply","return the item 指「退貨」，符合保留收據的情境。"],
["The conference room is equipped ____ a large screen and a video camera.","with","for","of","at","be equipped with 表示「配備有……」。"],
["Neither the manager nor the assistants ____ aware of the schedule change.","were","was","is","has been","neither A nor B 的動詞與較近的主詞一致，assistants 為複數，用 were。"],
["Our quarterly sales rose ____ after the company introduced online ordering.","significantly","significant","significance","signify","修飾動詞 rose 要用副詞 significantly。"],
["The technician ____ installed our network also provides free phone support.","who","which","whose","whom","先行詞是人，且關係代名詞在子句中作主詞，用 who。"],
["Because the flight was overbooked, two passengers were offered a full ____.","refund","receipt","salary","deadline","機位超賣，乘客得到全額「退款」refund。"],
["The hotel offers a discount to guests who stay for three ____ nights or more.","consecutive","considerate","constructive","conclusive","three consecutive nights 表示「連續三晚」。"],
["If the client ____ the contract today, we can begin construction on Monday.","signs","will sign","signed","signing","if 條件句表未來情況時，用現在簡單式代替未來式。"],
["The office will be closed next week ____ the floors are being replaced.","while","during","for","despite","空格後是完整子句，用連接詞 while；during 後面接名詞。"],
["Ms. Chen is responsible for ____ new employees to company policies.","introducing","introduce","introduced","introduction","be responsible for 後接動名詞；introduce A to B 表示「向 A 介紹 B」。"],
["Of the four designs submitted, the one from Harlan Studio was the ____.","most creative","more creative","creatively","creativity","四個作品中比較，用最高級 the most creative。"],
["The invoice should ____ to the accounting department before the end of the month.","be sent","send","sending","have sent","invoice 是被寄送的對象，助動詞 should 後用被動 be sent。"],
["Customers can track their orders by ____ the number printed on the confirmation e-mail.","entering","attending","hiring","inviting","enter the number 表示「輸入號碼」。"],
["The company plans to ____ its operations into Southeast Asia next spring.","expand","expire","expose","expect","expand operations into 表示「將業務擴展到……」。"],
["The store manager suggested that each clerk ____ a name tag during working hours.","wear","wears","wore","wearing","suggest 表「建議」時，that 子句用（should）＋原形動詞。"],
["____ you have any questions about your benefits, please contact Human Resources.","Should","Would","Unless","Whether","條件句 If you should have... 省略 if 時倒裝為 Should you have...。"],
["The restaurant has received excellent reviews ____ it opened in March.","since","until","during","from","現在完成式＋since＋過去時間點，表示「自從……以來」。"],
["Our supplier apologized for the ____ in delivering the office chairs.","delay","belay","relay","display","因延遲交貨而道歉，delay in V-ing 表示「……的延誤」。"],
["The annual report was so ____ that the board asked for a shorter summary.","detailed","detailing","details","detail","so＋形容詞＋that；detailed 為「詳盡的」。"],
["Applicants must have at least three years of ____ in customer service.","experience","experienced","experiment","expert","three years of 後接名詞 experience（經驗）。"],
["The seminar has been moved to Room 402 to ____ a larger audience.","accommodate","accumulate","accompany","accomplish","accommodate 表示「容納」，符合換到較大場地的情境。"],
["Mr. Rossi arrived early ____ he could review his notes before the presentation.","so that","in order to","because of","as well as","so that＋主詞＋can/could 表示目的；in order to 後接原形動詞。"]
];
const shape = (r, i) => { const o = r.slice(1, 5), a = (i * 7 + (i >> 2)) % 4; [o[0], o[a]] = [o[a], o[0]]; return { q: r[0], o, a, e: r[5] }; };
const grouped = gs => { let n = 0; return gs.map(g => ({ ...g, items: g.items.map(r => shape(r, n++)) })); };
const sets = [{ id: 'part5-01', title: 'Part 5 句子填空 1', sub: 'Incomplete Sentences', groups: [{ items: part5.map(shape) }] },
  { id: 'part6-01', title: 'Part 6 段落填空 1', sub: 'Text Completion', groups: grouped(part6) },
  { id: 'part7-01', title: 'Part 7 閱讀測驗 1', sub: 'Reading Comprehension', groups: grouped(part7) }];
for (const s of sets) for (const g of s.groups) for (const m of g.items) {
  if (new Set(m.o).size !== 4 || !m.e ) throw new Error('題目格式錯誤：' + m.q);
}
writeFileSync(new URL('../../toeic-data.js', import.meta.url), 'window.TOEIC_SETS = ' + JSON.stringify(sets, null, 1) + ';\n');
const n = [0, 0, 0, 0]; sets.forEach(s => s.groups.forEach(g => g.items.forEach(m => n[m.a]++))); console.log('answers A-D', n);
