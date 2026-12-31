// A made-up diary for looking around before you load your own. The films are real; the dates and ratings are invented.
const SAMPLE = `Name,Year,Rating,Rewatch,Watched Date,Director,Actors,Genres,Spoken Languages,Runtime
The Passion of Joan of Arc,1928,5,,2023-01-01,Carl Theodor Dreyer,Renée Falconetti; Eugène Silvain; André Berley,Drama; History,No Language,82
Network,1976,4,,2023-03-16,Sidney Lumet,Faye Dunaway; William Holden; Peter Finch,Drama,English,122
Aftersun,2022,4.5,,2023-03-25,Charlotte Wells,Paul Mescal; Frankie Corio,Drama,English,101
Pan's Labyrinth,2006,4,,2023-04-07,Guillermo del Toro,Ivana Baquero; Sergi López; Maribel Verdú,Fantasy; Drama; War,Spanish,118
The Apartment,1960,4.5,,2023-07-03,Billy Wilder,Jack Lemmon; Shirley MacLaine; Fred MacMurray,Comedy; Drama; Romance,English,125
Oppenheimer,2023,4,,2023-07-21,Christopher Nolan,Cillian Murphy; Emily Blunt; Matt Damon,Drama; History,English,181
The Room,2003,1,,2023-08-10,Tommy Wiseau,Tommy Wiseau; Juliette Danielle; Greg Sestero,Drama; Romance,English,99
Past Lives,2023,4,,2023-08-17,Celine Song,Greta Lee; Teo Yoo; John Magaro,Drama; Romance,English; Korean,106
Blade Runner 2049,2017,,,2023-08-20,Denis Villeneuve,Ryan Gosling; Harrison Ford; Ana de Armas,Science Fiction; Drama,English,164
A Separation,2011,4.5,,2023-09-20,Asghar Farhadi,Payman Maadi; Leila Hatami; Sareh Bayat,Drama,Persian,123
Modern Times,1936,4,,2023-10-08,Charlie Chaplin,Charlie Chaplin; Paulette Goddard; Henry Bergman,Comedy; Drama; Romance,English,87
Memories of Murder,2003,4.5,,2023-10-18,Bong Joon Ho,Song Kang-ho; Kim Sang-kyung; Kim Roi-ha,Crime; Drama; Thriller,Korean,131
After Hours,1985,4,,2023-11-12,Martin Scorsese,Griffin Dunne; Rosanna Arquette; Verna Bloom,Comedy; Thriller,English,97
Rear Window,1954,4.5,,2023-11-18,Alfred Hitchcock,James Stewart; Grace Kelly; Wendell Corey,Thriller; Mystery,English,112
L'Eclisse,1962,3.5,,2023-11-23,Michelangelo Antonioni,Alain Delon; Monica Vitti; Francisco Rabal,Drama; Romance,Italian,126
Incendies,2010,4.5,,2023-12-09,Denis Villeneuve,Lubna Azabal; Mélissa Désormeaux-Poulin; Maxim Gaudette,Drama; War; Mystery,French; Arabic; English,131
Anatomy of a Fall,2023,4,,2024-01-24,Justine Triet,Sandra Hüller; Swann Arlaud; Milo Machado-Graner,Thriller; Mystery; Crime,French; English,152
The Handmaiden,2016,4,,2024-02-11,Park Chan-wook,Kim Tae-ri; Kim Min-hee; Ha Jung-woo,Thriller; Drama; Romance,Korean; Japanese,145
The Zone of Interest,2023,4,,2024-02-17,Jonathan Glazer,Christian Friedel; Sandra Hüller,Drama; History; War,German; Polish,105
Mad Max: Fury Road,2015,4.5,,2024-02-20,George Miller,Tom Hardy; Charlize Theron; Nicholas Hoult,Action; Adventure; Science Fiction,English,121
Perfect Days,2023,4,,2024-03-06,Wim Wenders,Kōji Yakusho; Tokio Emoto; Arisa Nakano,Drama,Japanese; English,124
No Country for Old Men,2007,4.5,,2024-03-13,Joel Coen; Ethan Coen,Tommy Lee Jones; Javier Bardem; Josh Brolin,Crime; Drama; Thriller,English; Spanish,122
A Time for Drunken Horses,2000,4.5,,2024-03-17,Bahman Ghobadi,Ayoub Ahmadi; Rojin Younessi,Drama; War,Kurdish; Persian,80
Dune: Part Two,2024,4,,2024-03-19,Denis Villeneuve,Timothée Chalamet; Zendaya; Rebecca Ferguson,Science Fiction; Adventure,English,167
Oldboy,2003,4,,2024-04-11,Park Chan-wook,Choi Min-sik; Yoo Ji-tae; Kang Hye-jung,Drama; Thriller; Mystery; Action,Korean,120
Taxi,2015,4,,2024-04-13,Jafar Panahi,Jafar Panahi; Nasrin Sotoudeh,Drama; Comedy,Persian,82
Mirror,1975,5,,2024-06-22,Andrei Tarkovsky,Margarita Terekhova; Ignat Daniltsev,Drama; History,Russian; Spanish,107
Where Is the Friend's House?,1987,4.5,,2024-07-06,Abbas Kiarostami,Babek Ahmedpour; Ahmed Ahmedpour,Drama; Family,Persian,83
A Trip to the Moon,1902,4,,2024-07-28,Georges Méliès,Georges Méliès; Victor André; Bleuette Bernon,Adventure; Science Fiction; Fantasy,No Language,15
M,1931,4.5,,2024-08-04,Fritz Lang,Peter Lorre; Otto Wernicke; Gustaf Gründgens,Drama; Thriller; Crime,German,111
Stalker,1979,5,,2024-08-21,Andrei Tarkovsky,Alisa Freindlich; Aleksandr Kaydanovskiy; Anatoliy Solonitsyn,Science Fiction; Drama,Russian,162
Phantom Thread,2017,4.5,,2024-08-29,Paul Thomas Anderson,Daniel Day-Lewis; Vicky Krieps; Lesley Manville,Drama; Romance,English; French,130
Wings of Desire,1987,4,,2024-08-30,Wim Wenders,Bruno Ganz; Solveig Dommartin; Otto Sander,Drama; Fantasy; Romance,German; English; French,128
Black Girl,1966,4,,2024-08-31,Ousmane Sembène,Mbissine Thérèse Diop; Anne-Marie Jelinek,Drama,French,59
Arrival,2016,4,,2024-09-01,Denis Villeneuve,Amy Adams; Jeremy Renner; Forest Whitaker,Drama; Science Fiction; Mystery,English,116
GoodFellas,1990,4.5,,2024-09-07,Martin Scorsese,Robert De Niro; Ray Liotta; Joe Pesci,Drama; Crime,English; Italian,145
Sunset Boulevard,1950,4.5,,2024-09-17,Billy Wilder,William Holden; Gloria Swanson; Erich von Stroheim,Drama,English,110
Eraserhead,1977,3.5,,2024-10-06,David Lynch,Jack Nance; Charlotte Stewart; Allen Joseph,Horror; Fantasy,English,89
The Substance,2024,,,2024-10-06,Coralie Fargeat,Demi Moore; Margaret Qualley; Dennis Quaid,Horror; Science Fiction,English,141
Wild Strawberries,1957,4.5,,2024-10-08,Ingmar Bergman,Victor Sjöström; Bibi Andersson; Ingrid Thulin,Drama,Swedish; Latin,92
Anatomy of a Fall,2023,4,Yes,2024-10-19,Justine Triet,Sandra Hüller; Swann Arlaud; Milo Machado-Graner,Thriller; Mystery; Crime,French; English,152
Megalopolis,2024,1.5,,2024-11-13,Francis Ford Coppola,Adam Driver; Giancarlo Esposito; Nathalie Emmanuel,Science Fiction; Drama,English,138
Sunrise: A Song of Two Humans,1927,4.5,,2024-11-28,F. W. Murnau,George O'Brien; Janet Gaynor; Margaret Livingston,Drama; Romance,No Language,95
Anora,2024,3.5,,2024-12-23,Sean Baker,Mikey Madison; Mark Eydelshteyn; Yura Borisov,Drama; Comedy; Romance,English; Russian,139
Andrei Rublev,1966,4.5,,2025-01-01,Andrei Tarkovsky,Anatoliy Solonitsyn; Ivan Lapikov; Nikolay Grinko,Drama; History,Russian; Italian,183
Lady Bird,2017,4,,2025-01-02,Greta Gerwig,Saoirse Ronan; Laurie Metcalf; Tracy Letts,Drama; Comedy,English,94
Seven Samurai,1954,5,,2025-01-12,Akira Kurosawa,Toshirō Mifune; Takashi Shimura; Yoshio Inaba,Action; Drama,Japanese,207
All We Imagine as Light,2024,4,,2025-01-19,Payal Kapadia,Kani Kusruti; Divya Prabha; Chhaya Kadam,Drama; Romance,Malayalam; Hindi,118
Emilia Pérez,2024,2,,2025-02-07,Jacques Audiard,Zoe Saldaña; Karla Sofía Gascón; Selena Gomez,Crime; Drama; Thriller,Spanish; English,132
Interstellar,2014,4,,2025-02-15,Christopher Nolan,Matthew McConaughey; Anne Hathaway; Michael Caine,Adventure; Drama; Science Fiction,English,169
Oldboy,2003,4,Yes,2025-02-28,Park Chan-wook,Choi Min-sik; Yoo Ji-tae; Kang Hye-jung,Drama; Thriller; Mystery; Action,Korean,120
Flow,2024,4,,2025-03-02,Gints Zilbalodis,,Animation; Fantasy; Adventure,No Language,85
Nosferatu,1922,3.5,,2025-03-09,F. W. Murnau,Max Schreck; Gustav von Wangenheim; Greta Schröder,Fantasy; Horror,No Language,95
Three Colors: Blue,1993,4.5,,2025-03-10,Krzysztof Kieślowski,Juliette Binoche; Benoît Régent; Florence Pernel,Drama,French,98
Breathless,1960,,,2025-03-12,Jean-Luc Godard,Jean-Paul Belmondo; Jean Seberg; Daniel Boulanger,Drama; Crime,French; English,90
Moonlight,2016,4.5,,2025-03-16,Barry Jenkins,Trevante Rhodes; André Holland; Janelle Monáe,Drama,English,111
Sans Soleil,1983,4.5,,2025-03-23,Chris Marker,,Documentary,French; Japanese,103
The Worst Person in the World,2021,4,,2025-04-13,Joachim Trier,Renate Reinsve; Anders Danielsen Lie; Herbert Nordrum,Drama; Romance; Comedy,Norwegian,128
Sinners,2025,4,,2025-04-23,Ryan Coogler,Michael B. Jordan; Miles Caton; Hailee Steinfeld,Horror; Action; Thriller,English,138
Under the Skin,2013,4,,2025-05-15,Jonathan Glazer,Scarlett Johansson; Jeremy McWilliams,Thriller; Science Fiction,English,108
12 Angry Men,1957,4.5,,2025-06-17,Sidney Lumet,Martin Balsam; John Fiedler; Lee J. Cobb,Drama,English,97
2001: A Space Odyssey,1968,5,,2025-06-19,Stanley Kubrick,Keir Dullea; Gary Lockwood; William Sylvester,Science Fiction; Mystery; Adventure,English,149
Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb,1964,4.5,,2025-06-22,Stanley Kubrick,Peter Sellers; George C. Scott; Sterling Hayden,Comedy; War,English,95
Do the Right Thing,1989,4.5,,2025-07-05,Spike Lee,Danny Aiello; Ossie Davis; Ruby Dee,Drama; Comedy,English,120
Rashomon,1950,4.5,,2025-07-05,Akira Kurosawa,Toshirō Mifune; Machiko Kyō; Masayuki Mori,Crime; Drama; Mystery,Japanese,88
"Paris, Texas",1984,5,,2025-07-08,Wim Wenders,Harry Dean Stanton; Nastassja Kinski; Dean Stockwell,Drama,English; Spanish,147
Cats,2019,0.5,,2025-07-13,Tom Hooper,Francesca Hayward; James Corden; Judi Dench,Comedy; Fantasy; Drama,English,110
Taste of Cherry,1997,4,,2025-07-15,Abbas Kiarostami,Homayoun Ershadi; Abdolhosein Bagheri,Drama,Persian,95
Alien,1979,4.5,,2025-07-17,Ridley Scott,Sigourney Weaver; Tom Skerritt; John Hurt,Horror; Science Fiction,English,117
Close-Up,1990,5,,2025-07-20,Abbas Kiarostami,Hossain Sabzian; Mohsen Makhmalbaf; Abolfazl Ahankhah,Drama,Persian,98
Cold War,2018,4,,2025-07-28,Paweł Pawlikowski,Joanna Kulig; Tomasz Kot; Borys Szyc,Drama; Romance; Music,Polish; French,88
La Haine,1995,4.5,,2025-07-30,Mathieu Kassovitz,Vincent Cassel; Hubert Koundé; Saïd Taghmaoui,Drama,French,98
Cold War,2018,4,Yes,2025-08-02,Paweł Pawlikowski,Joanna Kulig; Tomasz Kot; Borys Szyc,Drama; Romance; Music,Polish; French,88
Barry Lyndon,1975,4.5,,2025-08-03,Stanley Kubrick,Ryan O'Neal; Marisa Berenson; Patrick Magee,Drama; Romance; War,English; German; French,185
Burning,2018,4.5,,2025-08-10,Lee Chang-dong,Yoo Ah-in; Steven Yeun; Jeon Jong-seo,Mystery; Drama; Thriller,Korean,148
The Double Life of Véronique,1991,4,,2025-08-19,Krzysztof Kieślowski,Irène Jacob; Halina Gryglaszewska; Kalina Jędrusik,Drama; Fantasy; Romance,French; Polish,98
The Gleaners and I,2000,4,,2025-08-24,Agnès Varda,Agnès Varda,Documentary,French,82
Sherlock Jr.,1924,4.5,,2025-08-31,Buster Keaton,Buster Keaton; Kathryn McGuire; Joe Keaton,Comedy; Action,No Language,45
Late Spring,1949,4.5,,2025-09-02,Yasujirō Ozu,Chishū Ryū; Setsuko Hara; Yumeji Tsukioka,Drama,Japanese,108
Metropolis,1927,4,,2025-09-13,Fritz Lang,Brigitte Helm; Alfred Abel; Gustav Fröhlich,Drama; Science Fiction,No Language,149
The Worst Person in the World,2021,4,Yes,2025-10-18,Joachim Trier,Renate Reinsve; Anders Danielsen Lie; Herbert Nordrum,Drama; Romance; Comedy,Norwegian,128
Shoplifters,2018,4,,2025-10-19,Hirokazu Kore-eda,Lily Franky; Sakura Ando; Mayu Matsuoka,Drama; Crime,Japanese,121
Amélie,2001,3.5,,2025-10-25,Jean-Pierre Jeunet,Audrey Tautou; Mathieu Kassovitz; Rufus,Comedy; Romance,French,122
One Battle After Another,2025,5,,2025-11-21,Paul Thomas Anderson,Leonardo DiCaprio; Sean Penn; Benicio del Toro,Thriller; Crime; Action,English; Spanish,162
Ikiru,1952,5,,2025-11-28,Akira Kurosawa,Takashi Shimura; Shinichi Himori,Drama,Japanese,143
Vagabond,1985,,,2025-11-28,Agnès Varda,Sandrine Bonnaire; Macha Méril,Drama,French,105
City Lights,1931,4.5,,2025-12-28,Charlie Chaplin,Charlie Chaplin; Virginia Cherrill; Florence Lee,Comedy; Drama; Romance,No Language,87
Sentimental Value,2025,4.5,,2026-01-02,Joachim Trier,Renate Reinsve; Stellan Skarsgård; Inga Ibsdotter Lilleaas,Drama,Norwegian; English,133
Blade Runner,1982,4,,2026-01-04,Ridley Scott,Harrison Ford; Rutger Hauer; Sean Young,Science Fiction; Drama; Thriller,English,118
Princess Mononoke,1997,4.5,,2026-01-09,Hayao Miyazaki,Yōji Matsuda; Yuriko Ishida,Adventure; Fantasy; Animation,Japanese,134
Come and See,1985,5,,2026-01-16,Elem Klimov,Aleksey Kravchenko; Olga Mironova; Liubomiras Laucevičius,War; Drama,Belarusian; Russian; German,142
It Was Just an Accident,2025,4.5,,2026-01-17,Jafar Panahi,Vahid Mobasseri; Mariam Afshari; Ebrahim Azizi,Drama; Thriller,Persian,103
The Shining,1980,4,,2026-01-17,Stanley Kubrick,Jack Nicholson; Shelley Duvall; Danny Lloyd,Horror; Thriller,English,144
Some Like It Hot,1959,3.5,,2026-01-19,Billy Wilder,Marilyn Monroe; Tony Curtis; Jack Lemmon,Comedy; Romance; Crime,English,122
Nights of Cabiria,1957,4.5,,2026-01-21,Federico Fellini,Giulietta Masina; François Périer; Franca Marzi,Drama; Romance,Italian,110
The Thin Red Line,1998,4.5,,2026-01-22,Terrence Malick,Sean Penn; Adrien Brody; Jim Caviezel,Drama; History; War,English,171
After Life,1998,4.5,,2026-01-25,Hirokazu Kore-eda,Arata Iura; Erika Oda; Susumu Terajima,Fantasy; Drama,Japanese,119
City of God,2002,4.5,,2026-01-28,Fernando Meirelles,Alexandre Rodrigues; Leandro Firmino; Phellipe Haagensen,Drama; Crime,Portuguese,129
The Battle of Algiers,1966,5,,2026-02-08,Gillo Pontecorvo,Brahim Haggiag; Jean Martin; Yacef Saadi,Drama; War; History,Arabic; French,121
Badlands,1973,4,,2026-02-14,Terrence Malick,Martin Sheen; Sissy Spacek; Warren Oates,Crime; Drama,English,94
High and Low,1963,4.5,,2026-02-18,Akira Kurosawa,Toshirō Mifune; Tatsuya Nakadai; Kyōko Kagawa,Crime; Drama; Mystery,Japanese,143
Solaris,1972,4.5,,2026-02-22,Andrei Tarkovsky,Natalya Bondarchuk; Donatas Banionis; Jüri Järvet,Drama; Science Fiction; Mystery,Russian,167
Taxi Driver,1976,4.5,,2026-02-23,Martin Scorsese,Robert De Niro; Jodie Foster; Cybill Shepherd,Crime; Drama,English; Spanish,114
Winter Sleep,2014,4,,2026-02-28,Nuri Bilge Ceylan,Haluk Bilginer; Melisa Sözen; Demet Akbağ,Drama,Turkish; English,196
The Seventh Seal,1957,4,,2026-03-13,Ingmar Bergman,Max von Sydow; Gunnar Björnstrand; Bengt Ekerot,Fantasy; Drama,Swedish; Latin,97
Magnolia,1999,4,,2026-03-23,Paul Thomas Anderson,Tom Cruise; Julianne Moore; John C. Reilly,Drama,English,189
Bohemian Rhapsody,2018,2.5,,2026-03-24,Bryan Singer,Rami Malek; Gwilym Lee; Lucy Boynton,Music; Drama,English,135
Get Out,2017,3.5,,2026-03-25,Jordan Peele,Daniel Kaluuya; Allison Williams; Bradley Whitford,Mystery; Thriller; Horror,English,104
Bicycle Thieves,1948,4.5,,2026-04-05,Vittorio De Sica,Lamberto Maggiorani; Enzo Staiola; Lianella Carell,Drama,Italian,89
Yol,1982,4.5,,2026-04-14,Şerif Gören; Yılmaz Güney,Tarık Akan; Şerif Sezer; Halil Ergün,Drama,Turkish; Kurdish,114
Pan's Labyrinth,2006,4,Yes,2026-04-23,Guillermo del Toro,Ivana Baquero; Sergi López; Maribel Verdú,Fantasy; Drama; War,Spanish,118
Three Colors: Red,1994,4.5,,2026-05-01,Krzysztof Kieślowski,Irène Jacob; Jean-Louis Trintignant,Drama; Mystery; Romance,French,99
Portrait of a Lady on Fire,2019,4.5,,2026-05-03,Céline Sciamma,Noémie Merlant; Adèle Haenel; Luàna Bajrami,Drama; Romance,French; Italian,121
Blue Velvet,1986,4,,2026-05-03,David Lynch,Kyle MacLachlan; Isabella Rossellini; Dennis Hopper,Mystery; Thriller; Crime,English,120
Winter Sleep,2014,4,Yes,2026-05-04,Nuri Bilge Ceylan,Haluk Bilginer; Melisa Sözen; Demet Akbağ,Drama,Turkish; English,196
My Neighbor Totoro,1988,4,,2026-05-09,Hayao Miyazaki,Noriko Hidaka; Chika Sakamoto,Fantasy; Animation; Family,Japanese,86
Playtime,1967,4,,2026-05-16,Jacques Tati,Jacques Tati; Barbara Dennek; Rita Maiden,Comedy,French; English; German,124
Porco Rosso,1992,4,,2026-05-17,Hayao Miyazaki,Shūichirō Moriyama; Tokiko Katō,Family; Comedy; Animation; Adventure,Japanese,93
Once Upon a Time in Anatolia,2011,4.5,,2026-05-28,Nuri Bilge Ceylan,Muhammet Uzuner; Yılmaz Erdoğan; Taner Birsel,Crime; Drama,Turkish,157
The Wind Will Carry Us,1999,4,,2026-06-04,Abbas Kiarostami,Behzad Dorani,Drama,Persian,118
The Tree of Life,2011,3.5,,2026-06-06,Terrence Malick,Brad Pitt; Sean Penn; Jessica Chastain,Drama; Fantasy,English,139
Nights of Cabiria,1957,4.5,Yes,2026-06-06,Federico Fellini,Giulietta Masina; François Périer; Franca Marzi,Drama; Romance,Italian,110
Phantom Thread,2017,4.5,Yes,2026-06-06,Paul Thomas Anderson,Daniel Day-Lewis; Vicky Krieps; Lesley Manville,Drama; Romance,English; French,130
Turtles Can Fly,2004,4.5,,2026-06-07,Bahman Ghobadi,Soran Ebrahim; Avaz Latif,Drama; War,Kurdish,98
Spirited Away,2001,4.5,,2026-06-07,Hayao Miyazaki,Rumi Hiiragi; Miyu Irino; Mari Natsuki,Animation; Family; Fantasy,Japanese,125
Incendies,2010,4.5,Yes,2026-06-10,Denis Villeneuve,Lubna Azabal; Mélissa Désormeaux-Poulin; Maxim Gaudette,Drama; War; Mystery,French; Arabic; English,131
Capernaum,2018,3.5,,2026-06-13,Nadine Labaki,Zain Al Rafeea; Yordanos Shiferaw,Drama,Arabic,126
Autumn Sonata,1978,4,,2026-06-16,Ingmar Bergman,Ingrid Bergman; Liv Ullmann; Lena Nyman,Drama,Swedish; English,93
Punch-Drunk Love,2002,4,,2026-06-20,Paul Thomas Anderson,Adam Sandler; Emily Watson; Philip Seymour Hoffman,Drama; Romance; Comedy,English,95
Tokyo Story,1953,4.5,,2026-06-21,Yasujirō Ozu,Chishū Ryū; Chieko Higashiyama; Setsuko Hara,Drama,Japanese,137
Harakiri,1962,5,,2026-06-22,Masaki Kobayashi,Tatsuya Nakadai; Akira Ishihama; Shima Iwashita,Action; Drama; History,Japanese,133
Mulholland Drive,2001,5,,2026-06-24,David Lynch,Naomi Watts; Laura Harring; Justin Theroux,Thriller; Drama; Mystery,English; Spanish,147
The Lighthouse,2019,3.5,,2026-07-11,Robert Eggers,Robert Pattinson; Willem Dafoe; Valeriia Karaman,Drama; Horror,English,109
"Paris, Texas",1984,5,Yes,2026-07-12,Wim Wenders,Harry Dean Stanton; Nastassja Kinski; Dean Stockwell,Drama,English; Spanish,147
Persona,1966,4.5,,2026-07-13,Ingmar Bergman,Bibi Andersson; Liv Ullmann; Margaretha Krook,Drama,Swedish,85
Fargo,1996,4,,2026-07-26,Joel Coen,Frances McDormand; William H. Macy; Steve Buscemi,Crime; Drama; Thriller,English,98
Cléo from 5 to 7,1962,4.5,,2026-07-30,Agnès Varda,Corinne Marchand; Antoine Bourseiller; Dominique Davray,Drama,French,90
Bicycle Thieves,1948,4.5,Yes,2026-08-05,Vittorio De Sica,Lamberto Maggiorani; Enzo Staiola; Lianella Carell,Drama,Italian,89
La Dolce Vita,1960,3.5,,2026-08-14,Federico Fellini,Marcello Mastroianni; Anita Ekberg; Anouk Aimée,Comedy; Drama,Italian; English; French,176
Little Women,2019,3.5,,2026-09-13,Greta Gerwig,Saoirse Ronan; Emma Watson; Florence Pugh,Drama; Romance; History,English; French,135
Chungking Express,1994,4.5,,2026-09-18,Wong Kar-wai,Brigitte Lin; Tony Leung Chiu-wai; Faye Wong,Drama; Comedy; Romance,Cantonese; Mandarin; English,103
Days of Heaven,1978,4.5,,2026-09-19,Terrence Malick,Richard Gere; Brooke Adams; Sam Shepard,Drama; Romance,English,94
Pierrot le Fou,1965,3,,2026-09-22,Jean-Luc Godard,Jean-Paul Belmondo; Anna Karina,Drama; Comedy; Crime,French,110
Parasite,2019,4.5,,2026-09-29,Bong Joon Ho,Song Kang-ho; Lee Sun-kyun; Cho Yeo-jeong,Comedy; Thriller; Drama,Korean,133
Perfect Blue,1997,4.5,,2026-09-30,Satoshi Kon,Junko Iwao; Rica Matsumoto,Animation; Thriller,Japanese,82
Pather Panchali,1955,4.5,,2026-10-03,Satyajit Ray,Kanu Banerjee; Karuna Banerjee; Subir Banerjee,Drama,Bengali,125
Mad Max: Fury Road,2015,4.5,Yes,2026-10-04,George Miller,Tom Hardy; Charlize Theron; Nicholas Hoult,Action; Adventure; Science Fiction,English,121
There Will Be Blood,2007,5,,2026-10-08,Paul Thomas Anderson,Daniel Day-Lewis; Paul Dano; Kevin J. O'Connor,Drama,English,158
The Grand Budapest Hotel,2014,4,,2026-10-09,Wes Anderson,Ralph Fiennes; Tony Revolori; Saoirse Ronan,Comedy; Drama,English; French,100
GoodFellas,1990,4.5,Yes,2026-10-10,Martin Scorsese,Robert De Niro; Ray Liotta; Joe Pesci,Drama; Crime,English; Italian,145
8½,1963,4,,2026-10-11,Federico Fellini,Marcello Mastroianni; Claudia Cardinale; Anouk Aimée,Drama,Italian; French; English,139
Happy Together,1997,4,,2026-10-13,Wong Kar-wai,Leslie Cheung; Tony Leung Chiu-wai; Chang Chen,Drama; Romance,Cantonese; Mandarin; Spanish,96
Raging Bull,1980,4,,2026-10-14,Martin Scorsese,Robert De Niro; Joe Pesci; Cathy Moriarty,Drama,English,129
Porco Rosso,1992,4,Yes,2026-10-14,Hayao Miyazaki,Shūichirō Moriyama; Tokiko Katō,Family; Comedy; Animation; Adventure,Japanese,93
Psycho,1960,4,,2026-10-21,Alfred Hitchcock,Anthony Perkins; Vera Miles; John Gavin,Horror; Thriller; Mystery,English,109
Joker,2019,3,,2026-10-22,Todd Phillips,Joaquin Phoenix; Robert De Niro; Zazie Beetz,Crime; Thriller; Drama,English,122
In the Mood for Love,2000,5,,2026-10-26,Wong Kar-wai,Tony Leung Chiu-wai; Maggie Cheung; Rebecca Pan,Drama; Romance,Cantonese,99
Koyaanisqatsi,1982,4,,2026-10-27,Godfrey Reggio,,Documentary,No Language,86
Paprika,2006,4,,2026-10-27,Satoshi Kon,Megumi Hayashibara; Tōru Emori,Animation; Science Fiction; Thriller,Japanese,90
Children of Men,2006,4.5,,2026-11-01,Alfonso Cuarón,Clive Owen; Clare-Hope Ashitey; Julianne Moore,Drama; Action; Thriller; Science Fiction,English,109
Petite Maman,2021,4,,2026-11-07,Céline Sciamma,Joséphine Sanz; Gabrielle Sanz; Nina Meurisse,Drama; Fantasy,French,73
Touki Bouki,1973,3.5,,2026-11-15,Djibril Diop Mambéty,Magaye Niang; Mareme Niang,Drama,Wolof; French,89
Tenet,2020,3,,2026-11-16,Christopher Nolan,John David Washington; Robert Pattinson; Elizabeth Debicki,Action; Thriller; Science Fiction,English,150
The Florida Project,2017,4,,2026-11-21,Sean Baker,Willem Dafoe; Brooklynn Prince; Bria Vinaite,Drama,English,112
Ida,2013,4,,2026-11-28,Paweł Pawlikowski,Agata Trzebuchowska; Agata Kulesza; Dawid Ogrodnik,Drama,Polish,82
Man with a Movie Camera,1929,4.5,,2026-11-28,Dziga Vertov,Mikhail Kaufman,Documentary,No Language,68
Vertigo,1958,4,,2026-12-06,Alfred Hitchcock,James Stewart; Kim Novak; Barbara Bel Geddes,Mystery; Romance; Thriller,English,128
Roma,2018,3.5,,2026-12-20,Alfonso Cuarón,Yalitza Aparicio; Marina de Tavira,Drama,Spanish,135
`;
