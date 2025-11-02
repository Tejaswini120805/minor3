document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('search-button');
    const searchInput = document.getElementById('search-input');
    const placeDetails = document.getElementById('place-details');
    const reviewForm = document.getElementById('review-form');
    let map;
    let marker;

    searchButton.addEventListener('click', async () => {
        const query = searchInput.value;
        if (!query) {
            return;
        }

        try {
            // Fetch place data
            const placeResponse = await fetch(`/api/place?q=${query}`);
            const placeData = await placeResponse.json();

            if (placeData.error) {
                alert(placeData.error);
                return;
            }

            // Display place details
            document.getElementById('place-name').textContent = placeData.name;
            document.getElementById('place-description').textContent = placeData.wikipedia_extracts ? placeData.wikipedia_extracts.text : 'No description available.';
            document.getElementById('place-rating').textContent = placeData.rate ? `${placeData.rate}/10` : 'N/A';
            document.getElementById('place-timings').textContent = placeData.opening_hours ? placeData.opening_hours : 'N/A';
            document.getElementById('place-entry-fee').textContent = placeData.fee ? 'Yes' : 'No';
            const websiteLink = document.getElementById('place-website');
            websiteLink.href = placeData.website;
            websiteLink.textContent = placeData.website;

            // Display nearby attractions, restaurants, and hotels
            const nearbyAttractions = document.getElementById('nearby-attractions');
            nearbyAttractions.innerHTML = '';
            placeData.nearby_attractions.forEach(attraction => {
                const li = document.createElement('li');
                li.textContent = attraction;
                nearbyAttractions.appendChild(li);
            });

            const restaurants = document.getElementById('restaurants');
            restaurants.innerHTML = '';
            placeData.restaurants.forEach(restaurant => {
                const li = document.createElement('li');
                li.textContent = restaurant;
                restaurants.appendChild(li);
            });

            const hotels = document.getElementById('hotels');
            hotels.innerHTML = '';
            placeData.hotels.forEach(hotel => {
                const li = document.createElement('li');
                li.textContent = hotel;
                hotels.appendChild(li);
            });


            // Fetch and display images
            const imagesResponse = await fetch(`/api/images?q=${query}`);
            const imagesData = await imagesResponse.json();
            const imageGallery = document.getElementById('image-gallery');
            imageGallery.innerHTML = '';
            imagesData.results.slice(0, 9).forEach(photo => {
                const img = document.createElement('div');
                img.className = 'col-md-4 mb-3';
                img.innerHTML = `<img src="${photo.urls.small}" class="img-fluid">`;
                imageGallery.appendChild(img);
            });

            // Fetch and display weather
            const { lat, lon } = placeData.point;
            const weatherResponse = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
            const weatherData = await weatherResponse.json();
            document.getElementById('weather-location').textContent = weatherData.name;
            document.getElementById('weather-description').textContent = weatherData.weather[0].description;
            document.getElementById('weather-temp').textContent = `${(weatherData.main.temp - 273.15).toFixed(2)}°C`;
            document.getElementById('weather-feels-like').textContent = `${(weatherData.main.feels_like - 273.15).toFixed(2)}°C`;

            // Initialize map
            if (!map) {
                map = L.map('map').setView([lat, lon], 13);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap contributors'
                }).addTo(map);
            } else {
                map.setView([lat, lon], 13);
            }

            if (marker) {
                map.removeLayer(marker);
            }
            marker = L.marker([lat, lon]).addTo(map)
                .bindPopup(placeData.name)
                .openPopup();

            // Fetch and display reviews
            fetchAndDisplayReviews(placeData.name);

            // Display the place details section
            placeDetails.style.display = 'block';

        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred while fetching data.');
        }
    });

    reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const placeName = document.getElementById('place-name').textContent;
        const author = document.getElementById('author-name').value;
        const content = document.getElementById('review-content').value;

        try {
            const response = await fetch('/api/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ placeName, author, content })
            });

            if (response.ok) {
                fetchAndDisplayReviews(placeName);
                reviewForm.reset();
            } else {
                alert('Failed to submit review.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred while submitting the review.');
        }
    });

    async function fetchAndDisplayReviews(placeName) {
        try {
            const response = await fetch(`/api/posts/${placeName}`);
            const posts = await response.json();
            const reviewsContainer = document.getElementById('reviews-container');
            reviewsContainer.innerHTML = '';
            posts.forEach(post => {
                const review = document.createElement('div');
                review.className = 'card mb-3';

                const cardBody = document.createElement('div');
                cardBody.className = 'card-body';

                const author = document.createElement('h5');
                author.className = 'card-title';
                author.textContent = post.author;

                const content = document.createElement('p');
                content.className = 'card-text';
                content.textContent = post.content;

                const date = document.createElement('p');
                date.className = 'card-text';
                const small = document.createElement('small');
                small.className = 'text-muted';
                small.textContent = new Date(post.createdAt).toLocaleString();
                date.appendChild(small);

                cardBody.appendChild(author);
                cardBody.appendChild(content);
                cardBody.appendChild(date);
                review.appendChild(cardBody);

                reviewsContainer.appendChild(review);
            });
        } catch (error) {
            console.error('Error:', error);
        }
    }

    $('a[data-toggle="tab"]').on('shown.bs.tab', function (e) {
        if (e.target.hash == '#map-container' && map) {
            map.invalidateSize();
        }
    });
});
