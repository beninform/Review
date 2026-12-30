// run functions after DOM loaded
document.addEventListener('DOMContentLoaded', () => {
	loadResponses();
});

const X_TO_GET = 5;  // how many nearest to the key value to get for stats buttons

const taskHead = document.querySelector('h3');
const imageTag = document.getElementById('pimg');
const inputZro = document.getElementById('input-0');
const inputOne = document.getElementById('input-1');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const gallBtn = document.getElementById('gall-btn');
const trStatus = document.getElementById('trial-status');
const togglBtn = document.querySelector('.tab-btn');
const tbContnr = document.getElementById('table-container'); // candidate rules table
const tabContr = document.querySelector('.tab-container');  // container of the tab controls (rules and instructions) 
const gallDiv = document.getElementById('gallery');
const countDiv = document.getElementById('task-count-display');

const likertDiv = document.createElement('div');
likertDiv.id = 'likert-container';
likertDiv.style.display = 'none';
likertDiv.innerHTML =
    '<div class="likert-scale">' +
        [...Array(11).keys()].map(i =>
            `<label class="likert-box"><input type="radio" name="likert" value="${i}"><span>${i}</span></label>`
        ).join('') +
    '</div>' +
    '<div class="likert-labels">' +
        '<span>Extremely easy</span>' +
        '<span>Extremely difficult</span>' +
    '</div>';
gallDiv.insertAdjacentElement('afterend', likertDiv);

togglBtn.addEventListener('click', (e) => {
    toggleCandidateRules();
})

const statsButtons = setUpStatsButtons();

//  declare globals
let loadedFiles = [];
let data = [];
let imgNums = [];
let tskNums = [];
let tskTims = [];
let skpTsks = [];
let taskArr = [];
let index = 0;
let fileExtn = '';
let activeGalleryBtn = null;


function loadResponses() {
    const fileInput = document.querySelector('.fileInput');

    const fileListDiv = document.createElement('div');
    fileListDiv.id = 'file-list';
    fileInput.insertAdjacentElement('afterend', fileListDiv);

    fileInput.addEventListener('change', (e) => {
        const files = e.target.files;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const filename = file.name;
            fileExtn = getExtension(filename);

            if (fileExtn != 'csv') {
                alert(`Cannot use ${filename}! Only csv files!`);
                continue;
            }

            const sessionType = getSessionType(filename);
            if (sessionType == 'wcr') {
                wCandidateRules();
            }

            const fileRows = [];

            Papa.parse(file, {
                download: true,
                header: true,
                keepEmptyRows: false,
                skipEmptyLines: true,
                step: function(row) {
                    if (row.data && row.data.imagenr) {
                        fileRows.push(row.data);
                    }
                },
                complete: function() {
                    loadedFiles.push({ name: filename, rows: fileRows });
                    renderFileList();
                    rebuildData();
                }
            });
        }

        fileInput.value = '';
    });
}


function renderFileList() {
    const fileListDiv = document.getElementById('file-list');
    fileListDiv.innerHTML = '';

    for (let i = 0; i < loadedFiles.length; i++) {
        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.alignItems = 'center';
        item.style.gap = '6px';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = loadedFiles[i].name;
        nameSpan.title = loadedFiles[i].name; 
        nameSpan.style.maxWidth = '150px';
        nameSpan.style.overflow = 'hidden';
        nameSpan.style.textOverflow = 'ellipsis';
        nameSpan.style.whiteSpace = 'nowrap';

        const delBtn = document.createElement('button');
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', () => {
            loadedFiles.splice(i, 1);
            renderFileList();
            rebuildData();
        });

        item.appendChild(nameSpan);
        item.appendChild(delBtn);
        fileListDiv.appendChild(item);
    }
}


// re-initialise globals for new file
function rebuildData() {
    const hasWcr = loadedFiles.some(file => getSessionType(file.name) === 'wcr');
    if (hasWcr) {
        wCandidateRules();
    } else {
        tbContnr.classList.add('hidden');
    }

    data = [];
    imgNums = [];
    tskNums = [];
    tskTims = [];
    skpTsks = [];
    taskArr = [];
    index = 0;

    let exampleAdded = false;

    for (let i = 0; i < loadedFiles.length; i++) {
        const rows = loadedFiles[i].rows;

        for (let j = 0; j < rows.length; j++) {
            const row = rows[j];

            if (row.blockId === 'Session 0' || row.imagenr === '1022') {
                if (exampleAdded) continue;
                exampleAdded = true;
            }

            data.push(row);

            const imgNum = row.imagenr;
            if (imgNum) {
                const tskNum = parseInt(imgNum) - 1;
                imgNums.push(imgNum);

                if (row.trial_status && row.trial_status.trim().startsWith('Skipped')) {
                    skpTsks.push(tskNum);
                } else if (row.trial_time) {
                    tskNums.push(tskNum);
                    tskTims.push(parseInt(row.trial_time));
                }
            }
        }
    }

    // display total task count (excludes eg task)
    countDiv.innerText = tskNums.length + skpTsks.length;

    if (data.length === 0) {
        taskHead.innerText = '';
        imageTag.src = '';
        inputZro.innerText = '';
        inputOne.innerText = '';
        trStatus.innerText = '';
        gallDiv.style.display = 'none';
        likertDiv.style.display = 'none';
        activeGalleryBtn = null;
        return;
    }

    tbody = generateTable();
    taskArr = [...Array(data.length).keys()]; // used for prev-next buttons (includes eg task)

    loadGallery(imgNums);
    gallDiv.style.display = "grid";
    likertDiv.style.display = "none";
    activeGalleryBtn = gallBtn;

    calcStats(tskTims); // also adds click to stat buttons
    updateDisplay(); // changes the displayed task, user responses and rules
}


prevBtn.addEventListener('click', () => {
  if (taskArr.length === 0) return;
  const pos = taskArr.indexOf(index);
  if (pos === -1) {
    index = taskArr[0];
  } else if (pos > 0) {
    index = taskArr[pos - 1];
  }
  updateDisplay();
});

nextBtn.addEventListener('click', () => {
  if (taskArr.length === 0) return;
  const pos = taskArr.indexOf(index);
  if (pos === -1) {
    index = taskArr[0];
  } else if (pos < taskArr.length - 1) {
    index = taskArr[pos + 1];
  }
  updateDisplay();
});

gallBtn.addEventListener('click', (e) => {
    if (data.length === 0) return;
    if (gallDiv.style.display === "grid") {
        gallDiv.style.display = "none";
        likertDiv.querySelectorAll('input').forEach(r => r.checked = false);
        likertDiv.style.display = "block";
        activeGalleryBtn = null;
    } else {
        loadGallery(imgNums);
        gallDiv.style.display = "grid";
        likertDiv.style.display = "none";
        activeGalleryBtn = e.currentTarget;
    }
});


function updateDisplay() {
    const dataLen = data.length-1;

    likertDiv.querySelectorAll('input').forEach(r => r.checked = false);

    // constrain the value of index to avoid errors
    if ( index < 0 ) {  // prevent index errors
        index = 0;
    }

    if ( index > dataLen ) {  // prevent index errors
        index = dataLen;
    }

    // get the detail of the task at the current index
    let taskRsp = data[index]
    const imageNr = taskRsp.imagenr;  // string BP No
    const blockId = taskRsp.blockId;
    const tStat   = taskRsp.trial_status;
    const jsnResp = JSON.parse(taskRsp.response);
    let imagNum = parseInt(imageNr);
    const taskNum = imagNum - 1;
    const srcText = `img/p${imageNr}.png`;
    const ruleA = jsnResp['a_rule'];
    const ruleB = jsnResp['b_rule'];
    if (blockId == 'Session 0') {
        taskHead.innerText = 'Example Task';
    } else {
        taskHead.innerText = blockId + ' Task ' + taskNum;
    }
    imageTag.src       = srcText;
    inputZro.innerText = ruleA;
    inputOne.innerText = ruleB;
    trStatus.innerText = tStat;

    if (imagNum==1022) {  // cater for inserted example problem - use eg rule from candidate rules, which is numbered 1
        imagNum=1;
    }
    populateTable(imagNum, tbody);

    const pos = taskArr.indexOf(index);
    const thumbs = gallDiv.querySelectorAll('img');
    thumbs.forEach(img => img.classList.remove('active-thumb'));
    if (thumbs[pos]) {
        thumbs[pos].classList.add('active-thumb');
        if (gallDiv.style.display === 'grid') {
            thumbs[pos].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
    }
}


function populateTable(bongProbNumber, tbody) {

    // get array for this BP's candidate rules
    const data = rulesArray.filter((item) => item.BP == bongProbNumber);    
    // shuffle(data);

    // Guard clause to handle empty arrays safely
    if (!data || data.length === 0) return;

    // Truncate table (drop all rows)
    tbody.innerHTML = '';

    // Loop through array to create rows and cells
    data.forEach(item => {  // each json element (each row)
        const row = document.createElement('tr');
        let aContent = item['A']  !== undefined ? item['A']  : '';
        let bContent = item['B']  !== undefined ? item['B']  : '';
        let aToolTip = item['A1'];
        let bToolTip = item['B1'];
        [aContent,bContent].forEach(cellContent => {
            const cell = document.createElement('td');
            cell.textContent = cellContent; 
            cell.setAttribute('onclick', 'logCellText(this)');
            span = document.createElement("span");
            span.classList.add("ToolTip")
            if (cellContent==aContent) {
                if (aToolTip) {
                    span.textContent = aToolTip;
                    cell.appendChild(span)
                }
            } else if (cellContent==bContent) {
                if (bToolTip) {
                    span.textContent = bToolTip;
                    cell.appendChild(span)
                }
            }
            row.appendChild(cell);
        });    
        tbody.appendChild(row);
    });
}


function generateTable() {
    // if rules table exists, drop it
    rulesTableSelector = '#rules-table';   
    removeIfExists(rulesTableSelector); 

    // Create table elements (excluding regular rows)
    const table = document.createElement('table');
    table.id = "rules-table";
    const thead = document.createElement('thead');
    const tbody = document.createElement('tbody');
    const headerRow = document.createElement('tr');

    const keys = ['A', 'B'];  // 
    keys.forEach(key => {
        if ( ['A', 'B'].includes(key) ) {
            const th = document.createElement('th');
            th.textContent = 'AI rule for set '+key;
            headerRow.appendChild(th);
        }
    });

    thead.appendChild(headerRow);

    // Assemble and inject the complete table into the DOM
    table.appendChild(thead);
    table.appendChild(tbody);
    
    tbContnr.appendChild(table);

    return tbody;
}


function removeIfExists (selector) {
  var x = document.querySelector(selector)
  if (x) x.remove()
}


function getExtension(filename) {
  const lastDotIndex = filename.lastIndexOf('.');
  // Ensure dot exists, is not the first character, and is not the last character
  if (lastDotIndex > 0 && lastDotIndex < filename.length - 1) {
    return filename.slice(lastDotIndex + 1);
  }
  return '';
}


function getSessionType(filename) {
    const uscoreIdx = filename.indexOf('_');
    if ( uscoreIdx>0 && uscoreIdx < filename.length - 1) {
       const sType = filename.slice(uscoreIdx+1,uscoreIdx+4);
       return sType;
    } else {
        return '';
    }
}


function toggleCandidateRules() {
    if ( tbContnr.classList.contains('hidden') ) {
        if ( fileExtn == 'csv' ) {
            tbContnr.classList.remove('hidden');
        }    
    } else {
        tbContnr.classList.add('hidden');
    };    
}


function wCandidateRules() {
    tbContnr.classList.remove('hidden');
}


function getNearestXToValInArr(valueIn, arrayIn, X_TO_GET) {
    // local copy of magic number of values to get for each key stat in timing
    const x_to_get = X_TO_GET;

    // a new array with each element having three values: value, index, distance
    const indexedArr = arrayIn.map((value, index) => ({
        value,
        index,
        distance: Math.abs(value - valueIn)
    }));    

    // the new array sorted by distance from the valueIn
    indexedArr.sort((a, b) => a.distance - b.distance)

    // the X entries with the shortest distance from valueIn (the closest)
    const newArr = indexedArr.slice(0, x_to_get);

    // the original index values of the X closest
    const idxArr = newArr.map(item => item.index);

    // the original task numbers of the X with timings closest to valueIn
    return idxArr.map(index => tskNums[index]);
}


function getHardestProblems() {
    const hardestProblems = [3, 71, 81, 89];

    return hardestProblems.filter(index => tskNums.includes(index));
}


function setUpStatsButtons() {

    // create five buttons for five stats points in the distribution of times
    const minBtn = document.createElement('button');
    const lQ_Btn = document.createElement('button');
    const hrdBtn = document.createElement('button');
    const uQ_Btn = document.createElement('button');
    const maxBtn = document.createElement('button');
    const skiBtn = document.createElement('button');

    minBtn.id = 'min-btn';
    lQ_Btn.id = 'loq-btn';
    hrdBtn.id = 'hrd-btn';
    uQ_Btn.id = 'upq-btn';
    maxBtn.id = 'max-btn';
    skiBtn.id = 'ski-btn';

    minBtn.classList.add('jspsych-btn');
    lQ_Btn.classList.add('jspsych-btn');
    hrdBtn.classList.add('jspsych-btn');
    uQ_Btn.classList.add('jspsych-btn');
    maxBtn.classList.add('jspsych-btn');
    skiBtn.classList.add('jspsych-btn');

    minBtn.innerText = 'Min';
    lQ_Btn.innerText = 'LQ';
    hrdBtn.innerText = 'Hard?';
    uQ_Btn.innerText = 'UQ';
    maxBtn.innerText = 'Max';
    skiBtn.innerText = 'Skips';

    const statsBtnsDiv = document.createElement('div');
    statsBtnsDiv.setAttribute('class', 'stats-button-div');

    statsBtnsDiv.appendChild(minBtn);
    statsBtnsDiv.appendChild(lQ_Btn);
    statsBtnsDiv.appendChild(hrdBtn);
    statsBtnsDiv.appendChild(uQ_Btn);
    statsBtnsDiv.appendChild(maxBtn);
    statsBtnsDiv.appendChild(skiBtn);

    tabContr.appendChild(statsBtnsDiv);   

    return [minBtn, lQ_Btn, hrdBtn, uQ_Btn, maxBtn, skiBtn];
}


function showRelatedGallery(task_array, clickedBtn) {
    if (!task_array || task_array.length === 0) return;
    if (gallDiv.style.display === "grid" && activeGalleryBtn === clickedBtn) {
        gallDiv.style.display = "none";
        likertDiv.querySelectorAll('input').forEach(r => r.checked = false);
        likertDiv.style.display = "block";
        activeGalleryBtn = null;
    } else {
        const imgNums3 = taskNumsToImgNums(task_array);
        loadGallery(imgNums3);
        gallDiv.style.display = "grid";
        likertDiv.style.display = "none";
        activeGalleryBtn = clickedBtn;
    }
}


function taskNumsToImgNums(task_array) {
    return task_array.map(num => 
        (num + 1).toString().padStart(4, '0')
    );
}


function calcStats(tskTims) {
    // local copy of magic number of values to get for each key stat in timing
    const x_to_get = X_TO_GET;

    if (tskTims.length > 0) {
        const sortedTasks = tskTims
            .map((time, i) => ({ time, tskNum: tskNums[i] }))
            .sort((a, b) => a.time - b.time || b.tskNum - a.tskNum);

        const len = sortedTasks.length;

        const lQ = ss.quantile(tskTims, 0.25);
        const uQ = ss.quantile(tskTims, 0.75);

        const tsksNrstToMin = sortedTasks.slice(0, x_to_get).map(t => t.tskNum);
        const tsksNrstToLQ  = getNearestXToValInArr(lQ, tskTims, x_to_get);
        const hardestTsks   = getHardestProblems();
        const tsksNrstToUQ  = getNearestXToValInArr(uQ, tskTims, x_to_get);
        const tsksNrstToMax = sortedTasks.slice(-x_to_get).reverse().map(t => t.tskNum);

        statsButtons[0].onclick = () => showRelatedGallery(tsksNrstToMin, statsButtons[0]);
        statsButtons[1].onclick = () => showRelatedGallery(tsksNrstToLQ, statsButtons[1]);
        statsButtons[2].onclick = () => showRelatedGallery(hardestTsks, statsButtons[2]);
        statsButtons[3].onclick = () => showRelatedGallery(tsksNrstToUQ, statsButtons[3]);
        statsButtons[4].onclick = () => showRelatedGallery(tsksNrstToMax, statsButtons[4]);
        statsButtons[5].onclick = () => showRelatedGallery(skpTsks, statsButtons[5]);
    }
}

// press "h" to hide figure labels
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key.toLowerCase() === 'h') {
        document.querySelectorAll('.fig-labels').forEach(label => label.classList.toggle('show'));
    }
    if (e.key === 'ArrowLeft') prevBtn.click();
    if (e.key === 'ArrowRight') nextBtn.click();
});