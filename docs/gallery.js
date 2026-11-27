function loadGallery(imgNums) {
  const gallery = document.getElementById('gallery');
  const imgContainer = document.querySelector('.img-container');
  imgContainer.innerHTML = '';

  taskArr = [];
  let galTaskNumbers = [];
  imgNums.forEach(imageNr => {
    let imagNum = parseInt(imageNr);
    const taskNum = imagNum - 1;
    
    const ixx = data.findIndex(item => parseInt(item.imagenr) === imagNum);
    if (ixx !== -1) {
      taskArr.push(ixx);
    }

    let taskNo = taskNum.toString();
    if (taskNo == '1021') {
      taskNo = 'eg';
    }
    galTaskNumbers.push(taskNo);

    // Wrap both image and label in an anchor tag to make the whole card clickable
    const link = document.createElement('a');
    link.onclick = () => {
      if (ixx !== -1) {
        index = ixx;
        console.log('g22 index', index);
        updateDisplay();
      }
    };

    link.className = 'card';

    const img = document.createElement('img');
    img.src = `img/p${imageNr}.png`;
    img.alt = `Image ${imageNr}`;
    img.loading = 'lazy'; // Improves scrolling performance for large lists

    const label = document.createElement('span');
    label.textContent = `${taskNo}`;

    link.appendChild(img);
    link.appendChild(label);
    imgContainer.appendChild(link);
  });
}