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
Bus Driver: Hey there. Need a hand finding your bus?
* [I used to study here. It's been a while.]
    ~ james_trust += 1
    Bus Driver: Let me guess. You found your old lecture hall, but the coffee shop's gone.
    -> name
* [Does this bus go to Marine Drive?]
    Bus Driver: Just finished my shift, I'm afraid. I'm heading that way myself.
    -> name
* [I'm just looking around.]
    Bus Driver: Best way to do it. Give yourself time to get lost.
    -> name
* [I'm good, thanks.]
    Bus Driver: Enjoy your day.
    -> back
=== back ===
# TARGET: bus_exchange
Bus Driver: Back again. What can I do for you?
-> name
=== name ===
* [How long have you worked here?]
    Bus Driver: Thirty-seven years. I still get asked if I'm new.
* [Do you know this campus well?]
    Bus Driver: After thirty-seven years, I can tell which stop we're at by the potholes.
- James: James Walker, by the way. Three more weeks and I hand in the keys.
* [Congratulations! Any plans?]
    James: Sleep past five. See what breakfast tastes like sitting down.
* [Will you miss it?]
    ~ james_trust += 1
    James: I'll miss the suitcases.
    James: Every fall they bring their whole lives in two bags. Four years later, nothing fits.
- James: I'm taking a walk down to Marine Drive. There's a bench outside the Commonsblock.
-> invite
=== invite ===
* [What's special about that bench?]
    James: My wife Margaret used to meet me there every Friday. # MOOD: quiet
    James: First Friday since she died that I've felt like going back.
* [That's quite a walk after a shift.]
    James: My wife used to wait there for me. I want to take a photograph back to where we took it. # MOOD: quiet
- James: I'd be glad of some company. Meet me by the bench? # MOOD: warm
-> offer
=== offer ===
+ [I'll meet you there. How do I find it?]
    James: Look for the wooden bench by the Commonsblock on Lower Mall. I'll bring the photo.
    -> marine
+ [Maybe later.]
    James: Sure. Catch me here before I head out.
    -> again
+ [I'll pass, thanks.]
    James: Fair enough. Safe travels.
    -> again
=== again ===
# TARGET: bus_exchange
James: Still up for a visit to Marine Drive?
-> offer
=== marine ===
# QUEST: the_last_ride
# TARGET: marine
James: I almost sat on her side. Funny how you remember. # MOOD: quiet
* [Mind if I sit here?]
    ~ empty_seat = true
    ~ james_trust += 1
    James: Please. She'd have liked you.
* [What was Margaret like?]
    James: She could get a stranger's life story before the light turned green.
* [Give him a moment.]
    ~ james_trust += 1
    James: Thanks for letting me have a minute.
- James: She used to say I spent more time talking to students than driving. # MOOD: warm
* [Was she right?]
    James: Ask anyone who ever missed a connection.
* [Is that the photograph?]
    James: It is. September 2001. A student took it for us.
- James: Here. See anyone you recognize?
-> photo
=== photo ===
+ [Look at the driver.]
    James: I had dark hair once. There's your proof.
    -> photo
+ [Look at the woman on the bench.]
    James: That's Margaret. She's holding my coffee so I'd stop hiding behind it. # MOOD: quiet
    -> photo
+ [Who's the girl in the red scarf?]
    James: She rode with me most evenings. One night she left a blue notebook on the back seat. # MOOD: quiet
    -> register
=== register ===
* [Did she ever come back for it?]
    James: I kept looking for that scarf. Never saw it again.
* [How do you remember the colour?]
    James: I wrote it down. We logged everything, even single gloves.
- James: Here's the lost property register. Look at the last entry.
* [Read the entry for April 26, 2002.]
    Register: Blue notebook. Inside cover marked C. Transferred to lost property. Box 17.
- James: The old depot donated its unclaimed boxes to a campus history project. I took over the maps. # MOOD: warm
* [Who handled the donation?]
    James: Emily. She's working at Irving. She gave me this receipt for the whole collection.
* [How do we know Box 17 was included?]
    James: Emily at Irving checked the boxes in herself. Let's look at her receipt.
- Receipt: UBC-TR-2002-017 · Boxes 14–19 · Received by Emily · Irving K. Barber Learning Centre
-> request
=== request ===
+ [Why does it matter so much to you?]
    James: I got people home for thirty-seven years. I'd like to get one more thing home, too. # MOOD: quiet
    -> ask
+ [What would you like me to do?]
    James: Just find out if it's still there. No need to read anyone's private thoughts.
    -> ask
=== ask ===
James: Would you take the receipt to Emily and ask her to check Box 17? # MOOD: warm
+ [Yes. I'll take the receipt to Irving.]
    James: Thanks. If she needs me, the depot has my number.
    -> notebook
+ [I can't promise that right now.]
    James: I'll keep the receipt safe.
    -> reconsider
=== reconsider ===
# TARGET: marine
James: Good to see you again.
-> ask
=== notebook ===
# QUEST: forgotten_notebook
# TARGET: irving
Student: Hi. Are you looking for something?
* [Are you Emily? James Walker sent me.]
    Emily: Yes. How's James taking retirement?
* [Show the donation receipt.]
    Emily: That's my signature. I'm Emily. This came from the old bus depot.
- 
* [Could you check Box 17 for a blue notebook?]
    Emily: Here it is. There's a folded map inside the cover.
- Emily: The author marked these four pages for visitors. Want to take a look?
* [Read the first marked page.]
    Notebook: September 18, 2001. Still getting lost. Still pretending I know where I'm going.
- 
* [Turn to the next marker.]
    Notebook: November 23, 2001. Sarah found three more people. Professor Bennett agreed to help. We're calling it Project Tomorrow.
- 
* [Check the April entry.]
    Notebook: April 19, 2002. We made a promise today. Twenty-five years. Same place. No excuses.
-
* [Unfold the map.]
    Notebook: April 26, 2002. Start where the mountains meet the sea. — Claire
- Emily: Twenty-five years after 2002. That's this year.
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
* [He's not retired yet. And we don't know that anyone went missing.]
-
Maya: You're really taking the fun out of this.
Emily: We're looking for facts, Maya.
Maya: And I'm looking for a story. Ideally, one with facts.
# TARGET: lower_mall
Student: She asked me where the bus stop was. She mentioned a route number I'd never heard of.
Worker: I thought she was waiting for someone. She kept checking the time.
Resident: She asked whether a building was still there.
Later, a girl wearing a red scarf approaches.
Girl: Excuse me. Do you know when the last bus leaves?
* [Where are you going?]
-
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
* [That building looks familiar.]
-
Emily: It should. You're standing about fifty metres from it.
* [It doesn't look the same.]
-
Emily: Neither does anything else after twenty-five years.
# TARGET: main_mall
You compare the archived photographs with the present campus.
Emily: Nobody photographs the bench they sat on every day. Then one day it disappears, and nobody remembers exactly what it looked like.
Alex: This isn't a construction map. Look at the markings.
* [What do they mean?]
-
Alex: They're places somebody wanted to remember.
You discover six marked locations.
~ archives = true
-> investigation
=== tomorrow ===
# TARGET: faculty_club
David: Where did you get this? Claire's notebook?
* [You knew her?]
-
David: She was one of my students. Six students with too much ambition and not enough money.
David: They wanted to make a record of ordinary life at UBC. Not the official history. Their history.
* [What happened?]
-
David: Graduation happened. Life has a way of interrupting even the best plans.
* [They promised to come back this year.]
-
David: Sarah might know more.
-> letters
=== letters ===
# QUEST: letters_across_the_ocean
Daniel: I live forty minutes away.
* [So why haven't you been back?]
-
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
* [What can I do?]
-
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
* [What can I do?]
-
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
* [What can I do?]
-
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
* [What can I do?]
-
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
* [What can I do?]
-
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
* [What can I do?]
-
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
* [What can I do?]
-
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
* [Are you Claire?]
-
Girl: Did they come back?
* [Some of them are trying.]
-
Girl: That's good.
* [Would you like me to stay?]
-
Girl: No. You've got people waiting for you, too.
-> capsule
=== capsule ===
# QUEST: lost_time_capsule
Alex: The archive staff have authorised the retrieval. Well, there it is.
Emily: Twenty-five years.
Maya: Should I film this?
* [Ask everyone first.]
-
Claire's letter: I hope you still talk to Sarah, even if you live on opposite sides of the world. Most of all, I hope you haven't forgotten what it felt like to be here.
James: She wrote about me? I was just the bus driver.
Sarah: You were never just the bus driver.
James: I suppose you never really know what you mean to other people.
-> farewell
=== farewell ===
# TARGET: bus_exchange
James: When I started working here, I thought this would be a temporary job.
* [Thirty-seven years is quite temporary.]
-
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
