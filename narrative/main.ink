VAR james_trust = 0
VAR sarah_trust = 0
VAR consent = false
VAR witnesses = false
VAR archives = false
VAR relay = false
-> encounter
=== encounter ===
James: First day here?
* [I'm new here.]
    James: Welcome to UBC.
    -> ride
* [I used to study here.]
    ~ james_trust += 1
    James: Coming back, huh?
    -> ride
=== ride ===
# QUEST: the_last_ride
# TARGET: james
James: Thirty-seven years. It's the people I remember.
James: A girl in a red scarf left a notebook.
* [Tell me about her.]
    ~ james_trust += 1
    -> notebook
* [Let's find it.]
    -> notebook
=== notebook ===
# TARGET: irving
You find a notebook marked Project Tomorrow, 2001.
-> investigation
=== investigation ===
+ {not witnesses} [Interview Maya and the witnesses.]
    -> passenger
+ {not archives} [Compare old campus photographs with Emily.]
    -> campus
+ {witnesses && archives} [Meet Professor Bennett.]
    -> tomorrow
=== passenger ===
# TARGET: lower_mall
Maya: Three witnesses, three different stories.
A girl in a red scarf asks about the last bus.
Girl: I'm supposed to meet someone.
~ witnesses = true
-> investigation
=== campus ===
# TARGET: rose_garden
Emily: This map isn't wrong. It's twenty-five years out of date.
You match the old photographs and discover a hidden record.
~ archives = true
-> investigation
=== tomorrow ===
David: Six students promised to return. Life got in the way.
-> letters
=== letters ===
Sarah: What if it doesn't feel like home anymore?
* [You can participate from wherever you are.]
    ~ sarah_trust += 1
    -> campus_relay
* [I hope you'll come back in person.]
    -> campus_relay
=== campus_relay ===
# QUEST: campus_relay
You retrace the old campus checkpoints and assemble the map.
~ relay = true
-> night
=== night ===
Sarah: Claire died before she could return.
* [May we share her story with others?]
    Sarah: Yes, but only the records we have permission to share.
    ~ consent = true
    -> capsule
* [We can keep her memories private.]
    ~ sarah_trust += 1
    -> capsule
=== capsule ===
# TARGET: rose_garden
Alex helps you retrieve the archived time capsule.
James: All those years, I thought I was just driving a bus.
-> farewell
=== farewell ===
James: There's always another story around the corner.
* {consent} [Create a public exhibition of authorized records.]
    -> public_ending
* [Return the private records to their owners.]
    -> private_ending
* [Start a new Project Tomorrow with today's students.]
    -> future_ending
=== public_ending ===
# ENDING: public
The Stories We Share
-> END
=== private_ending ===
# ENDING: private
Some Things Stay With Us
-> END
=== future_ending ===
# ENDING: future
Tomorrow Begins Again
-> END
