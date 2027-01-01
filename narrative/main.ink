VAR james_trust = 0
VAR sarah_trust = 0
VAR consent = false
VAR witnesses = false
VAR archives = false
VAR deferred = false
VAR empty_seat = false
VAR done_home = false
VAR done_story = false
VAR done_buildings = false
VAR done_lecture = false
VAR done_return = false
VAR done_ocean = false
VAR done_dinner = false
-> encounter
=== encounter ===
# TARGET: bus_exchange
James: Hey there. Looking for something?
* [It's my first time here.]
    James: Everyone gets lost here eventually. Even the professors.
    -> introduction
* [I used to study here.]
    ~ james_trust += 1
    James: Ah. One of the returning ones. People who spend half the afternoon wondering where their favourite coffee shop went.
    -> introduction
* [Just exploring.]
    James: Best way to get to know this place.
    -> introduction
=== introduction ===
James: Thirty-seven years behind the wheel. Another few weeks and they'll finally be rid of me.
Player: You're retiring?
James: That's what they keep telling me.
# QUEST: meet_james_off_duty
-> ride
=== ride ===
# TARGET: lower_mall
James: Ask me again when I'm sitting at home on a Monday morning with nowhere to go.
James: My wife used to say I'd finally have time to finish the garden.
Player: Used to?
James: She passed away a few years ago. Anyway, feel like taking a walk?
* [I'd like that.]
    ~ james_trust += 1
    -> walk
* [Maybe later.]
    ~ deferred = true
    -> deferred_ride
=== deferred_ride ===
# QUEST: paused
James: No rush. Enjoy your afternoon.
* [Return to James when he is off duty.]
    -> walk
=== walk ===
James: Every September, thousands of people arrive thinking they're going to be here forever.
James: Then four years later, they're dragging suitcases to the bus stop, trying not to cry.
Player: You remember them?
James: Not all of them. But some. There was one girl. Always wore a red scarf. Even in September.
James: One evening she left a notebook behind. Never got the chance to return it.
Player: Why not?
James: She never came back. I think the notebook ended up with some things I donated.
* [I'll see what I can find.]
    -> notebook
* [Would you like some company first?]
    -> seat
=== seat ===
# QUEST: the_empty_seat
James: My wife used to meet me here after work. Every Friday, rain or shine.
Player: Do you still come here?
James: Most Fridays.
Player: Would you like some company?
James: That would be nice.
~ empty_seat = true
~ james_trust += 1
-> notebook
=== notebook ===
# QUEST: forgotten_notebook
# TARGET: irving
Emily: Can I help you?
Player: I'm looking for an old notebook. A bus driver donated it recently.
Emily: You're going to have to be a little more specific.
Player: It belonged to a student about twenty-five years ago.
Emily: Wait. Is this about the notebook with the strange map?
You examine the donated notebook.
September 18, 2001. First week of classes. Still getting lost. Still pretending I know where I'm going.
November 23, 2001. Sarah found three more people. Professor Bennett agreed to help. We're calling it Project Tomorrow.
April 19, 2002. We made a promise today. Twenty-five years. Same place. No excuses.
April 26, 2002. If anyone finds this, start where the mountains meet the sea. Everything else will make sense. I hope. — Claire
Emily: Twenty-five years after 2002. That's 2027.
Player: This year.
Emily: Quite a coincidence, isn't it?
-> investigation
=== investigation ===
+ {not witnesses} [Investigate the missing passenger with Maya.]
    -> passenger
+ {not archives} [Compare old campus photographs with Emily.]
    -> campus
+ {witnesses && archives} [Meet Professor Bennett.]
    -> tomorrow
=== passenger ===
# QUEST: missing_passenger
# TARGET: nest
Maya: A missing student, a mysterious notebook and a retired bus driver?
Player: He's not retired yet. And we don't know that anyone went missing.
Maya: You're really taking the fun out of this.
Emily: We're looking for facts, Maya.
Maya: And I'm looking for a story. Ideally, one with facts.
# TARGET: lower_mall
Student: She asked me where the bus stop was. She mentioned a route number I'd never heard of.
Worker: I thought she was waiting for someone. She kept checking the time.
Resident: She asked whether a building was still there.
Later, a girl wearing a red scarf approaches.
Girl: Excuse me. Do you know when the last bus leaves?
Player: Where are you going?
Girl: I'm meeting some friends. Somewhere near the garden.
# TARGET: rose_garden
Girl: Do you think people ever really keep the promises they make at university?
* [Some do.]
    Girl: I hope you're right.
    -> garden
* [People change.]
    Girl: I suppose they do.
    -> garden
* [What kind of promise?]
    Girl: The kind you make when you think you have all the time in the world.
    -> garden
=== garden ===
Girl: Thank you. I can find my way from here.
She walks away.
~ witnesses = true
-> investigation
=== campus ===
# QUEST: campus_that_was
Emily: Look at the background.
Player: That building looks familiar.
Emily: It should. You're standing about fifty metres from it.
Player: It doesn't look the same.
Emily: Neither does anything else after twenty-five years.
# TARGET: main_mall
You compare the archived photographs with the present campus.
Emily: Nobody photographs the bench they sat on every day. Then one day it disappears, and nobody remembers exactly what it looked like.
Alex: This isn't a construction map. Look at the markings.
Player: What do they mean?
Alex: They're places somebody wanted to remember.
You discover six marked locations.
~ archives = true
-> investigation
=== tomorrow ===
# TARGET: faculty_club
David: Where did you get this? Claire's notebook?
Player: You knew her?
David: She was one of my students. Six students with too much ambition and not enough money.
David: They wanted to make a record of ordinary life at UBC. Not the official history. Their history.
Player: What happened?
David: Graduation happened. Life has a way of interrupting even the best plans.
Player: They promised to come back this year.
David: Sarah might know more.
-> letters
=== letters ===
# QUEST: letters_across_the_ocean
Daniel: I live forty minutes away.
Player: So why haven't you been back?
Daniel: That's a very good question.
Olivia: When you're twenty-two, you think the world is small. Then you grow up and realise how far away everyone is.
Michael: We used to have dinner together every Friday. Now we mostly send birthday messages.
Anna: I've moved house five times. Somehow, that box always came with me.
Sarah: I don't think you can bring everyone back.
* [You can participate from wherever you are.]
    ~ sarah_trust += 1
    -> side_hub
* [I hope you'll come back in person.]
    -> side_hub
=== side_hub ===
-> offer_home
=== offer_home ===
* [A Place Called Home]
    -> side_home
* [Not now.]
    -> offer_story
=== side_home ===
# QUEST: home
Emily: People keep asking me where I'm from.
Player: What can I do?
Emily: Sometimes home is where people expect to see you tomorrow.
Collect three student accounts at the Nest.
One student misses family dinners; another has never lived away from home; a third calls the library home.
Ask each student whether their account may be archived.
Emily: Then we can make a record that belongs to them, not to us.
~ done_home = true

-> offer_story

=== offer_story ===
* [The Story We Shouldn't Tell]
    -> side_story
* [Not now.]
    -> offer_buildings
=== side_story ===
# QUEST: story
Maya: It's a good story. People would read it.
Player: What can I do?
Maya: But Sarah hasn't agreed to an interview.
Review the draft and separate public facts from private correspondence.
The draft contains a private letter and a verified campus photograph.
Remove the letter and request permission for the photograph.
Maya: A good story isn't worth breaking someone's trust.
~ done_story = true

-> offer_buildings

=== offer_buildings ===
* [The Buildings We Lost]
    -> side_buildings
* [Not now.]
    -> offer_lecture
=== side_buildings ===
# QUEST: buildings
Alex: Half the places I worked on ten years ago aren't here anymore.
Player: What can I do?
Alex: I kept a few photographs.
Compare the archived photograph with the present street.
The doorway is gone, but the street alignment matches.
Record the matching viewpoint and mark the uncertainty.
Alex: That's better than pretending we know everything.
~ done_buildings = true

-> offer_lecture

=== offer_lecture ===
* [One Last Lecture]
    -> side_lecture
* [Not now.]
    -> offer_return
=== side_lecture ===
# QUEST: lecture
David: I taught here for forty years.
Player: What can I do?
David: The best classes were the ones where I learned something.
Invite former students to an informal lecture.
Two alumni send questions; another offers a recording.
Ask David which question he wants to discuss.
David: The better thing was to leave them with questions.
~ done_lecture = true

-> offer_return

=== offer_return ===
* [The Long Way Home]
    -> side_return
* [Not now.]
    -> offer_ocean
=== side_return ===
# QUEST: return
Sarah: I don't know if I'm ready to come back.
Player: What can I do?
Sarah: Everything will look different.
Prepare a quiet walking route with places Sarah remembers.
Sarah asks to avoid the old apartment and begin at the garden.
Offer a remote visit or a private walk without cameras.
Sarah: Thank you for letting me decide.
~ done_return = true
~ sarah_trust += 1
-> offer_ocean

=== offer_ocean ===
* [Across the Ocean]
    -> side_ocean
* [Not now.]
    -> offer_dinner
=== side_ocean ===
# QUEST: ocean
Olivia: I can't leave my family for a reunion.
Player: What can I do?
Olivia: That doesn't mean I've forgotten.
Arrange a remote reunion time that works for Olivia.
Her evening overlaps with Vancouver's morning.
Confirm the time and test the call.
Olivia: For once, the distance doesn't seem quite so far.
~ done_ocean = true

-> offer_dinner

=== offer_dinner ===
* [The Friday Dinner]
    -> side_dinner
* [Not now.]
    -> relay
=== side_dinner ===
# QUEST: dinner
Michael: We never went anywhere particularly special.
Player: What can I do?
Michael: That's what makes it special now.
Find the old meeting place using Michael's directions.
The original venue is no longer available in this fictional story.
Choose a new accessible meeting place and invite the group.
Michael: We don't need the same table. Just the same people.
~ done_dinner = true

-> relay
=== relay ===
# QUEST: campus_relay
Daniel: We made a treasure hunt. For ourselves. Twenty-five years in the future.
# TARGET: irving
You match an old photograph.
# TARGET: buchanan
Claire, recording: If you're listening to this in twenty-five years, congratulations. You remembered.
# TARGET: main_mall
Michael, recording: I bet Daniel got lost.
Daniel, recording: I'm literally the one who made the map.
# TARGET: west_mall
You compare the old and new maps.
# TARGET: lower_mall
You recover the route clue.
# TARGET: rose_garden
Sarah, recording: And I hope we come back.
We leave. We change. We remember. We return.
-> night
=== night ===
Sarah: Claire died. She got sick a few years after graduation. We thought she would get better.
Sarah: Flights were expensive. Work was busy. There was always another year. Until there wasn't.
* [You don't have to come back to remember her.]
    ~ sarah_trust += 1
    Sarah: Thank you. I needed to hear that.
    -> permission
* [Would you like to tell the others about her?]
    Sarah: Maybe it's time.
    -> permission
=== permission ===
* [May we share her story with others?]
    Sarah: Only records whose owners have agreed. I'll help you obtain permission.
    ~ consent = true
    -> apparition
* [We can keep her memories private.]
    ~ sarah_trust += 1
    -> apparition
=== apparition ===
# TARGET: rose_garden
Girl: Hello again.
Player: Are you Claire?
Girl: Did they come back?
Player: Some of them are trying.
Girl: That's good.
Player: Would you like me to stay?
Girl: No. You've got people waiting for you, too.
-> capsule
=== capsule ===
# QUEST: lost_time_capsule
Alex: The archive staff have authorised the retrieval. Well, there it is.
Emily: Twenty-five years.
Maya: Should I film this?
Player: Ask everyone first.
Claire's letter: I hope you still talk to Sarah, even if you live on opposite sides of the world. Most of all, I hope you haven't forgotten what it felt like to be here.
James: She wrote about me? I was just the bus driver.
Sarah: You were never just the bus driver.
James: I suppose you never really know what you mean to other people.
-> farewell
=== farewell ===
# TARGET: bus_exchange
James: When I started working here, I thought this would be a temporary job.
Player: Thirty-seven years is quite temporary.
James: Apparently, I'm terrible at making plans.
{empty_seat: James: Thanks for sitting with me that afternoon.}
{sarah_trust >= 2: Sarah joins the gathering in person.}
{done_ocean: Olivia joins by video call.}
{done_dinner: Michael invites the group to dinner.}
{done_home: Emily brings the student accounts.}
{done_lecture: David shares the lecture recording.}
{done_buildings: Alex brings the annotated photographs.}
{done_story: Maya presents a privacy-reviewed draft.}
James: Keep exploring. There's always another story around the corner.
* {consent} [Create a public exhibition of authorized records.]
    -> public_ending
* [Return the private records to their owners.]
    -> private_ending
* [Start a new Project Tomorrow with today's students.]
    -> future_ending
=== public_ending ===
# ENDING: public
The Stories We Share
Emily: History isn't just about the people whose names end up on buildings.
Maya: Sometimes it's about the people who waited for the bus.
-> END
=== private_ending ===
# ENDING: private
Some Things Stay With Us
Sarah: I thought coming back would hurt. A little. But I'm glad I came.
-> END
=== future_ending ===
# ENDING: future
Tomorrow Begins Again
Emily: So, another twenty-five years?
Maya: That's a ridiculous amount of time.
James: Just don't wait that long to call each other.
-> END
