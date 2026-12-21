const CATEGORIES = {
  filmy_bajki: {
    label: 'Filmy i bajki',
    words: [
      'Shrek', 'Osioł ze Shreka', 'Kot w Butach', 'Lord Farquaad', 'Harry Potter',
      'Hermiona Granger', 'Voldemort', 'Dumbledore', 'Hagrid', 'Darth Vader',
      'Yoda', 'Luke Skywalker', 'Gandalf', 'Gollum', 'Frodo', 'Spider-Man',
      'Batman', 'Joker', 'Iron Man', 'Kapitan Ameryka', 'Hulk', 'Deadpool',
      'Thanos', 'Jack Sparrow', 'Elsa', 'Olaf', 'Simba', 'Mufasa', 'Pumba',
      'Myszka Miki', 'Kaczor Donald', 'Kubuś Puchatek', 'SpongeBob', 'Patryk Rozgwiazda',
      'Homer Simpson', 'Scooby-Doo', 'Minionek', 'Barbie', 'Wednesday', 'Kevin McCallister',
      'Buzz Astral', 'Chudy', 'Stich', 'Godzilla', 'King Kong', 'Kung Fu Panda',
      'McQueen', 'Złomek', 'James Bond', 'Indiana Jones', 'Rocky Balboa', 'Terminator',
      'John Wick', 'Walter White', 'Forrest Gump', 'Rick Sanchez', 'Tom i Jerry',
      'Różowa Pantera', 'Bugs Bunny', 'Królik Bugs', 'Smerf', 'Gargamel', 'Asterix', 'Obelix'
    ]
  },
  gry_anime: {
    label: 'Gry i anime',
    words: [
      'Geralt z Rivii', 'Yennefer', 'Ciri', 'Mario', 'Luigi', 'Bowser',
      'Pikachu', 'Ash Ketchum', 'Sonic', 'Steve z Minecrafta', 'Creeper', 'Enderman',
      'Kratos', 'Lara Croft', 'Pac-Man', 'Kirby', 'Link', 'Zelda',
      'Freddy Fazbear', 'CJ z GTA', 'Trevor z GTA', 'Sans', 'Master Chief',
      'Ezio Auditore', 'Arthur Morgan', 'Ellie', 'Joel', 'Jinx', 'Yasuo', 'Teemo',
      'Naruto', 'Sasuke', 'Goku', 'Vegeta', 'Luffy', 'Zoro', 'Gojo Satoru',
      'Tanjiro', 'Levi Ackerman', 'Eren Yeager', 'Saitama', 'Light Yagami',
      'Doraemon', 'Shadow the Hedgehog', 'Sub-Zero', 'Scorpion', 'Waluigi', 'Among Us Impostor'
    ]
  },
  prawdziwi: {
    label: 'Prawdziwi ludzie i celebryci',
    words: [
      'Robert Lewandowski', 'Iga Świątek', 'Adam Małysz', 'Kamil Stoch', 'Wojciech Szczęsny',
      'Mariusz Pudzianowski', 'Marcin Najman', 'Cristiano Ronaldo', 'Lionel Messi', 'Neymar',
      'Mbappe', 'Michael Jordan', 'LeBron James', 'Mike Tyson', 'Usain Bolt', 'Max Verstappen',
      'Elon Musk', 'Steve Jobs', 'Bill Gates', 'Mark Zuckerberg', 'Taylor Swift',
      'Michael Jackson', 'Freddie Mercury', 'Beyonce', 'Eminem', 'Snoop Dogg', 'Ed Sheeran',
      'Justin Bieber', 'Billie Eilish', 'Lady Gaga', 'Rihanna', 'Elvis Presley',
      'MrBeast', 'IShowSpeed', 'PewDiePie', 'Friz', 'Wersow', 'Budda', 'Mata',
      'Taco Hemingway', 'Dawid Podsiadło', 'Sanah', 'Magda Gessler', 'Robert Makłowicz',
      'Gordon Ramsay', 'Keanu Reeves', 'Leonardo DiCaprio', 'Dwayne The Rock Johnson',
      'Tom Cruise', 'Johnny Depp', 'Will Smith', 'Jackie Chan', 'Arnold Schwarzenegger',
      'Cezary Pazura', 'Piotr Adamczyk', 'Papież Franciszek', 'Donald Trump', 'Barack Obama'
    ]
  },
  historia_mity: {
    label: 'Historia, mity i legendy',
    words: [
      'Albert Einstein', 'Mikołaj Kopernik', 'Maria Skłodowska-Curie', 'Leonardo da Vinci',
      'Nikola Tesla', 'Isaac Newton', 'Fryderyk Chopin', 'Mozart', 'Beethoven',
      'Pablo Picasso', 'Vincent van Gogh', 'Kleopatra', 'Juliusz Cezar', 'Napoleon Bonaparte',
      'Aleksander Wielki', 'Krzysztof Kolumb', 'Abraham Lincoln', 'Mieszko I',
      'Bolesław Chrobry', 'Józef Piłsudski', 'Jan III Sobieski', 'Tadeusz Kościuszko',
      'Adam Mickiewicz', 'Juliusz Słowacki', 'William Szekspir', 'Sokrates', 'Arystoteles',
      'Zeus', 'Hades', 'Posejdon', 'Atena', 'Apollo', 'Herkules', 'Achilles', 'Meduza',
      'Thor', 'Loki', 'Odyn', 'Anubis', 'Drakula', 'Frankenstein', 'Robin Hood',
      'Król Artur', 'Merlin', 'Sherlock Holmes', 'Zorro', 'Smok Wawelski', 'Pan Twardowski',
      'Święty Mikołaj', 'Czerwony Kapturek', 'Pinokio', 'Kopciuszek', 'Królewna Śnieżka', 'Tarzan'
    ]
  }
};

function getCategoryList() {
  return [
    { id: 'all', label: 'Wszystkie postacie' },
    ...Object.entries(CATEGORIES).map(([id, data]) => ({ id, label: data.label }))
  ];
}

function getPool(categoryId) {
  if (categoryId && categoryId !== 'all' && CATEGORIES[categoryId]) {
    const cat = CATEGORIES[categoryId];
    return cat.words.map((word) => ({ word, category: cat.label }));
  }
  const all = [];
  for (const cat of Object.values(CATEGORIES)) {
    for (const word of cat.words) {
      all.push({ word, category: cat.label });
    }
  }
  return all;
}

function pickUniqueWords(categoryId, count) {
  const pool = [...getPool(categoryId)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function getCategoryLabel(categoryId) {
  if (!categoryId || categoryId === 'all') return 'Wszystkie postacie';
  return CATEGORIES[categoryId]?.label || 'Wszystkie postacie';
}

module.exports = {
  CATEGORIES,
  getCategoryList,
  pickUniqueWords,
  getCategoryLabel
};
