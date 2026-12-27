--------------------------- MODULE CarouselScroll ---------------------------
(* A carousel's page and its scroll position (src/internal/impl/carousel.ts). *)
(* The person scrolls the viewport; the parts, rotation and the owner set the *)
(* page; the owner takes or refuses, now or later, what a scroll asked for.   *)
(* `scrollend` is handled after the scroll it ends, and the person may have   *)
(* taken hold of the viewport again by then.                                  *)
EXTENDS Naturals

CONSTANTS Pages, MaxActs

VARIABLES
  pos,      \* the page nearest to where the viewport is scrolled
  page,     \* the page the carousel holds
  aim,      \* where a scroll of ours is going, 0 when there is none
  asked,    \* the page the owner was last told of by a scroll, 0 when settled
  request,  \* what the owner hasn't answered yet, 0 when nothing
  touching, \* the person is scrolling
  ended,    \* a scrollend that isn't handled yet
  check,    \* a check that the owner took the page, due after it was told
  acts      \* how much the person and the parts did
vars == <<pos, page, aim, asked, request, touching, ended, check, acts>>

P == 1..Pages
Init == /\ pos = 1 /\ page = 1 /\ aim = 0 /\ asked = 0 /\ request = 0
        /\ touching = FALSE /\ ended = FALSE /\ check = FALSE /\ acts = 0

Act == acts < MaxActs /\ acts' = acts + 1

(* What the carousel does when its page becomes `p`. *)
Show(p) == /\ page' = p
           /\ IF p = asked THEN asked' = 0 /\ aim' = aim
              ELSE /\ asked' = 0
                   /\ aim' = IF p = pos /\ aim = 0 THEN 0 ELSE p

(* A part, a key, rotation or the owner sets the page. *)
Press == /\ Act /\ \E p \in P \ {page} : Show(p)
         /\ UNCHANGED <<pos, request, touching, ended, check>>

(* The person takes hold of the viewport: a scroll of ours is over. *)
Touch == /\ Act /\ ~touching /\ touching' = TRUE /\ aim' = 0
         /\ UNCHANGED <<pos, page, asked, request, ended, check>>

(* A scroll of the person's passes a page: the owner is told, not during ours. *)
Swipe == /\ Act /\ touching
         /\ \E p \in P :
              /\ (p = pos + 1 \/ p + 1 = pos) /\ pos' = p
              /\ IF aim = 0 /\ p # page /\ p # asked
                 THEN asked' = p /\ request' = p
                 ELSE UNCHANGED <<asked, request>>
         /\ UNCHANGED <<page, aim, touching, ended, check>>

Release == /\ touching /\ touching' = FALSE /\ ended' = TRUE
           /\ UNCHANGED <<pos, page, aim, asked, request, check, acts>>

(* The browser gets to where we scroll, unless the person holds the viewport. *)
Arrive == /\ aim # 0 /\ ~touching /\ ~ended
          /\ pos' = aim /\ ended' = TRUE
          /\ UNCHANGED <<page, aim, asked, request, touching, check, acts>>

(* At rest on a page that isn't the carousel's: tell the owner once, and go *)
(* back if that doesn't change it.                                          *)
Settle == IF pos = page THEN aim' = 0 /\ asked' = 0 /\ check' = FALSE /\ UNCHANGED request
          ELSE IF pos = asked
          THEN aim' = page /\ asked' = 0 /\ check' = FALSE /\ UNCHANGED request
          ELSE aim' = 0 /\ asked' = pos /\ request' = pos /\ check' = TRUE

(* A scroll of ours that ended somewhere else is made again. *)
ScrollEnd == /\ ended /\ ended' = FALSE
             /\ IF touching THEN UNCHANGED <<aim, asked, request, check>>
                ELSE IF aim # 0 /\ aim # pos THEN UNCHANGED <<aim, asked, request, check>>
                ELSE Settle
             /\ UNCHANGED <<pos, page, touching, acts>>

Check == /\ check
         /\ IF touching \/ ended \/ aim # 0
            THEN check' = FALSE /\ UNCHANGED <<aim, asked, request>>
            ELSE Settle
         /\ UNCHANGED <<pos, page, touching, ended, acts>>

(* The owner takes what it was told of, or refuses it. *)
Take == /\ request # 0 /\ request' = 0
        /\ IF request = page THEN UNCHANGED <<page, aim, asked>> ELSE Show(request)
        /\ UNCHANGED <<pos, touching, ended, check, acts>>
Refuse == /\ request # 0 /\ request' = 0
          /\ UNCHANGED <<pos, page, aim, asked, touching, ended, check, acts>>

Quiet == ~touching /\ ~ended /\ ~check /\ request = 0 /\ aim = 0
Done == Quiet /\ UNCHANGED vars

Next == Press \/ Touch \/ Swipe \/ Release \/ Arrive \/ ScrollEnd \/ Check \/ Take \/ Refuse \/ Done
Spec == Init /\ [][Next]_vars
        /\ WF_vars(Release) /\ WF_vars(Arrive) /\ WF_vars(ScrollEnd) /\ WF_vars(Check)
        /\ WF_vars(Take \/ Refuse)

(* Nothing left to happen: the viewport shows the page the carousel holds. *)
AtRest == Quiet => pos = page
(* It gets there: the owner and the viewport don't send each other around. *)
Settles == <>[]Quiet
=============================================================================
