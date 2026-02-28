export function parseArtworksData() {
    const data = [];
    const sourceSection = document.getElementById('gallery-source-data');

    if (!sourceSection) return data;

    const articles = sourceSection.querySelectorAll('article');
    articles.forEach(article => {
        const index = parseInt(article.dataset.index);
        data[index - 1] = {
            id: index,
            imageUrl: article.dataset.imageUrl,
            title: article.querySelector('h3').textContent,
            desc: article.querySelector('p').textContent,
            youtubeUrl: article.dataset.youtubeUrl || '',
        };
    });

    return data;
}
