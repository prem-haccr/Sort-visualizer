let arr = [];
let originalArr = [];
let permanentSorted = new Set();
let comparisons = 0;
let swaps = 0;
let isSorting = false;
let isPaused = false;
let resumeResolver = null;
let lastBannerText = '';

const chart = document.getElementById('chart');
const bucketContainer = document.getElementById('bucketContainer');
const stepBanner = document.getElementById('stepBanner');
const algoSelect = document.getElementById('algoSelect');
const speedInput = document.getElementById('speed');
const pauseBtn = document.getElementById('pauseBtn');
const stepBtn = document.getElementById('stepBtn');

const complexityInfo = {
  quick:     'Time: O(n log n) avg / O(n²) worst | Space: O(log n)',
  bucket:    'Time: O(n + k) avg | Space: O(n + k)',
  bubble:    'Time: O(n²) | Space: O(1)',
  selection: 'Time: O(n²) | Space: O(1)',
  insertion: 'Time: O(n²) | Space: O(1)',
  merge:     'Time: O(n log n) | Space: O(n)'
};

algoSelect.addEventListener('change', () => {
  document.getElementById('complexityBadge').innerText = complexityInfo[algoSelect.value];
  bucketContainer.style.display = algoSelect.value === 'bucket' ? 'grid' : 'none';
  if (algoSelect.value === 'bucket') {
    initEmptyBuckets(Math.min(...arr), Math.max(...arr));
  }
  setBanner('Ready — Click "Start Sort" to visualize ' + algoSelect.options[algoSelect.selectedIndex].text);
});

function setBanner(text) {
  lastBannerText = text;
  stepBanner.innerText = isPaused ? `[PAUSED] ${text}` : text;
}

function generateArray() {
  if (isSorting) return;
  let size = parseInt(document.getElementById('arraySize').value, 10);
  if (isNaN(size) || size < 5) size = 5;
  if (size > 25) size = 25;
  document.getElementById('arraySize').value = size;

  originalArr = Array.from({ length: size }, () => Math.floor(Math.random() * 90) + 10);
  document.getElementById('customValues').value = originalArr.join(', ');
  resetOriginal();
}

function applyCustomArray() {
  if (isSorting) return;
  const raw = document.getElementById('customValues').value;
  const parsed = raw
    .split(',')
    .map(s => parseInt(s.trim(), 10))
    .filter(n => !isNaN(n) && n > 0);

  if (parsed.length < 2) {
    alert('Please enter at least 2 positive integers separated by commas (e.g., 45, 12, 89, 23).');
    return;
  }
  if (parsed.length > 25) {
    alert('Please enter up to 25 numbers so the labels fit clearly on screen.');
    return;
  }

  originalArr = parsed;
  document.getElementById('arraySize').value = parsed.length;
  resetOriginal();
  setBanner(`Custom array of ${parsed.length} elements loaded. Click "Start Sort".`);
}

function resetOriginal() {
  if (isSorting) return;
  arr = [...originalArr];
  permanentSorted.clear();
  comparisons = 0;
  swaps = 0;
  document.getElementById('countBadge').innerText = arr.length;
  updateStats();
  render();

  if (algoSelect.value === 'bucket') {
    bucketContainer.style.display = 'grid';
    initEmptyBuckets(Math.min(...arr), Math.max(...arr));
  } else {
    bucketContainer.style.display = 'none';
  }

  stepBanner.classList.remove('paused-banner');
  setBanner('Array ready. Click "Start Sort" to begin.');
}

function updateStats() {
  document.getElementById('compCount').innerText = comparisons;
  document.getElementById('swapCount').innerText = swaps;
}

function render(comparing = [], swapping = [], pivot = []) {
  const maxVal = Math.max(...arr, 1);
  const maxBarPx = Math.max(130, chart.clientHeight - 52);

  chart.innerHTML = arr.map((val, idx) => {
    let stateClass = '';
    if (permanentSorted.has(idx)) stateClass = 'sorted';
    else if (pivot.includes(idx)) stateClass = 'pivot';
    else if (swapping.includes(idx)) stateClass = 'swapping';
    else if (comparing.includes(idx)) stateClass = 'comparing';

    const barHeight = Math.max(14, Math.round((val / maxVal) * maxBarPx));

    return `
      <div class="bar-wrapper">
        <div class="bar ${stateClass}" style="height: ${barHeight}px;"></div>
        <div class="bar-label">${val}</div>
      </div>
    `;
  }).join('');
}

window.addEventListener('resize', () => {
  if (!isSorting) render();
});

async function sleep() {
  await new Promise(res => setTimeout(res, Number(speedInput.value)));
  if (isPaused) {
    await new Promise(resolve => {
      resumeResolver = resolve;
    });
  }
}

function togglePause() {
  if (!isSorting) return;
  isPaused = !isPaused;

  if (isPaused) {
    pauseBtn.innerText = 'Resume ▶';
    pauseBtn.classList.add('resuming');
    stepBtn.disabled = false;
    stepBanner.classList.add('paused-banner');
    stepBanner.innerText = `[PAUSED] ${lastBannerText}`;
  } else {
    pauseBtn.innerText = 'Pause';
    pauseBtn.classList.remove('resuming');
    stepBtn.disabled = true;
    stepBanner.classList.remove('paused-banner');
    stepBanner.innerText = lastBannerText;
    if (resumeResolver) {
      const resolve = resumeResolver;
      resumeResolver = null;
      resolve();
    }
  }
}

function stepOnce() {
  if (!isSorting || !isPaused || !resumeResolver) return;
  const resolve = resumeResolver;
  resumeResolver = null;
  resolve();
}

function toggleControls(sorting) {
  isSorting = sorting;
  isPaused = false;
  resumeResolver = null;

  document.getElementById('sortBtn').disabled = sorting;
  document.getElementById('resetBtn').disabled = sorting;
  document.getElementById('genBtn').disabled = sorting;
  document.getElementById('applyCustomBtn').disabled = sorting;
  document.getElementById('customValues').disabled = sorting;
  document.getElementById('arraySize').disabled = sorting;
  algoSelect.disabled = sorting;

  pauseBtn.disabled = !sorting;
  pauseBtn.innerText = 'Pause';
  pauseBtn.classList.remove('resuming');
  stepBtn.disabled = true;
  stepBanner.classList.remove('paused-banner');
}

async function startSort() {
  if (isSorting) return;
  toggleControls(true);
  permanentSorted.clear();
  comparisons = 0;
  swaps = 0;
  updateStats();

  const choice = algoSelect.value;
  if (choice === 'quick') await quickSort(0, arr.length - 1);
  else if (choice === 'bucket') await bucketSort();
  else if (choice === 'bubble') await bubbleSort();
  else if (choice === 'selection') await selectionSort();
  else if (choice === 'insertion') await insertionSort();
  else if (choice === 'merge') await mergeSort(0, arr.length - 1);

  arr.forEach((_, i) => permanentSorted.add(i));
  render();
  toggleControls(false);
  setBanner('Sorting Complete! Every element is now in its final green position.');
}

// 1. Quick Sort (Lomuto Partition)
async function quickSort(low, high) {
  if (low === high) {
    permanentSorted.add(low);
    render();
    setBanner(`Single element [${arr[low]}] at index ${low} is already in its sorted position.`);
    await sleep();
    return;
  }
  if (low < high) {
    const pi = await partition(low, high);
    permanentSorted.add(pi);
    render();
    setBanner(`Pivot ${arr[pi]} placed at its final sorted index ${pi}. Recursively sorting left & right halves...`);
    await sleep();

    await quickSort(low, pi - 1);
    await quickSort(pi + 1, high);
  }
}

async function partition(low, high) {
  const pivotVal = arr[high];
  let i = low - 1;
  setBanner(`Partitioning range [${low}..${high}] with Pivot = ${pivotVal} (Purple)`);
  render([], [], [high]);
  await sleep();

  for (let j = low; j < high; j++) {
    comparisons++;
    updateStats();
    setBanner(`Comparing ${arr[j]} with Pivot ${pivotVal}`);
    render([j], [], [high]);
    await sleep();

    if (arr[j] < pivotVal) {
      i++;
      if (i !== j) {
        [arr[i], arr[j]] = [arr[j], arr[i]];
        swaps++;
        updateStats();
        setBanner(`${arr[i]} < Pivot ${pivotVal} → Swapped index ${i} and ${j}`);
        render([], [i, j], [high]);
        await sleep();
      }
    }
  }

  if (i + 1 !== high) {
    [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
    swaps++;
    updateStats();
  }
  render([], [i + 1], []);
  await sleep();
  return i + 1;
}

// 2. Bucket Sort (Scatter, Local Insertion Sort, Gather)
function initEmptyBuckets(minVal = 10, maxVal = 99) {
  const span = Math.max(1, maxVal - minVal + 1);
  const step = Math.ceil(span / 5);
  let html = '';
  for (let b = 0; b < 5; b++) {
    const low = minVal + b * step;
    const high = Math.max(low, Math.min(maxVal, low + step - 1));
    html += `
      <div class="bucket-box" id="bucket-${b}">
        <div class="bucket-items" id="bucket-items-${b}"></div>
        <div class="bucket-title">Bucket ${b} (${low}–${high})</div>
      </div>
    `;
  }
  bucketContainer.innerHTML = html;
}

function renderBuckets(buckets, activeBucket = -1, sortedBuckets = []) {
  buckets.forEach((bucket, bIdx) => {
    const box = document.getElementById(`bucket-${bIdx}`);
    const itemsEl = document.getElementById(`bucket-items-${bIdx}`);
    box.classList.toggle('active-bucket', bIdx === activeBucket);

    const isSorted = sortedBuckets.includes(bIdx);
    itemsEl.innerHTML = bucket
      .map(val => `<span class="bucket-chip ${isSorted ? 'sorted-chip' : ''}">${val}</span>`)
      .join('');
  });
}

async function bucketSort() {
  bucketContainer.style.display = 'grid';
  const bucketCount = 5;
  const buckets = Array.from({ length: bucketCount }, () => []);
  const maxVal = Math.max(...arr);
  const minVal = Math.min(...arr);
  const range = Math.max(1, maxVal - minVal + 1) / bucketCount;

  initEmptyBuckets(minVal, maxVal);

  // Phase 1: Scatter
  for (let i = 0; i < arr.length; i++) {
    const idx = Math.min(bucketCount - 1, Math.floor((arr[i] - minVal) / range));
    setBanner(`Phase 1 (Scatter): Moving ${arr[i]} into Bucket ${idx}`);
    render([i]);
    renderBuckets(buckets, idx);
    await sleep();

    buckets[idx].push(arr[i]);
    renderBuckets(buckets, idx);
    await sleep();
  }

  // Phase 2: Sort each bucket
  const sortedBuckets = [];
  for (let b = 0; b < bucketCount; b++) {
    setBanner(`Phase 2 (Sort Bucket ${b}): Sorting [${buckets[b].join(', ') || 'empty'}] using Insertion Sort`);
    renderBuckets(buckets, b, sortedBuckets);
    await sleep();

    for (let i = 1; i < buckets[b].length; i++) {
      let key = buckets[b][i];
      let j = i - 1;
      while (j >= 0) {
        comparisons++;
        updateStats();
        if (buckets[b][j] > key) {
          buckets[b][j + 1] = buckets[b][j];
          j--;
        } else {
          break;
        }
      }
      buckets[b][j + 1] = key;
      renderBuckets(buckets, b, sortedBuckets);
      await sleep();
    }
    sortedBuckets.push(b);
    renderBuckets(buckets, -1, sortedBuckets);
  }

  // Phase 3: Gather
  let k = 0;
  for (let b = 0; b < bucketCount; b++) {
    for (let val of buckets[b]) {
      arr[k] = val;
      swaps++;
      updateStats();
      permanentSorted.add(k);
      setBanner(`Phase 3 (Gather): Writing ${val} from Bucket ${b} back to index ${k}`);
      render([], [k]);
      renderBuckets(buckets, b, sortedBuckets);
      await sleep();
      k++;
    }
  }
  renderBuckets(buckets, -1, sortedBuckets);
}

// 3. Bubble Sort
async function bubbleSort() {
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length - i - 1; j++) {
      comparisons++;
      updateStats();
      setBanner(`Comparing ${arr[j]} and ${arr[j + 1]}`);
      render([j, j + 1]);
      await sleep();

      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        swaps++;
        updateStats();
        setBanner(`Swapped ${arr[j + 1]} and ${arr[j]}`);
        render([], [j, j + 1]);
        await sleep();
      }
    }
    permanentSorted.add(arr.length - i - 1);
  }
}

// 4. Selection Sort
async function selectionSort() {
  for (let i = 0; i < arr.length; i++) {
    let minIdx = i;
    for (let j = i + 1; j < arr.length; j++) {
      comparisons++;
      updateStats();
      setBanner(`Scanning for minimum: current min = ${arr[minIdx]}, checking ${arr[j]}`);
      render([minIdx, j]);
      await sleep();
      if (arr[j] < arr[minIdx]) minIdx = j;
    }
    if (minIdx !== i) {
      [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
      swaps++;
      updateStats();
      setBanner(`Placed minimum ${arr[i]} at index ${i}`);
      render([], [i, minIdx]);
      await sleep();
    }
    permanentSorted.add(i);
  }
}

// 5. Insertion Sort
async function insertionSort() {
  for (let i = 1; i < arr.length; i++) {
    let key = arr[i];
    let j = i - 1;
    setBanner(`Inserting key = ${key} into sorted left portion`);

    while (j >= 0) {
      comparisons++;
      updateStats();
      render([j, j + 1]);
      await sleep();

      if (arr[j] > key) {
        arr[j + 1] = arr[j];
        swaps++;
        updateStats();
        render([], [j, j + 1]);
        await sleep();
        j--;
      } else {
        break;
      }
    }
    arr[j + 1] = key;
    render([], [j + 1]);
    await sleep();
  }
}

// 6. Merge Sort
async function mergeSort(left, right) {
  if (left >= right) return;
  const mid = Math.floor((left + right) / 2);
  await mergeSort(left, mid);
  await mergeSort(mid + 1, right);
  await merge(left, mid, right);
}

async function merge(left, mid, right) {
  const leftArr = arr.slice(left, mid + 1);
  const rightArr = arr.slice(mid + 1, right + 1);
  let i = 0, j = 0, k = left;
  setBanner(`Merging sorted subarrays [${left}..${mid}] and [${mid + 1}..${right}]`);

  while (i < leftArr.length && j < rightArr.length) {
    comparisons++;
    updateStats();
    render([left + i, mid + 1 + j]);
    await sleep();

    if (leftArr[i] <= rightArr[j]) arr[k] = leftArr[i++];
    else arr[k] = rightArr[j++];
    swaps++;
    updateStats();
    render([], [k]);
    await sleep();
    k++;
  }

  while (i < leftArr.length) {
    arr[k] = leftArr[i++];
    swaps++;
    updateStats();
    render([], [k]);
    await sleep();
    k++;
  }

  while (j < rightArr.length) {
    arr[k] = rightArr[j++];
    swaps++;
    updateStats();
    render([], [k]);
    await sleep();
    k++;
  }
}

generateArray();